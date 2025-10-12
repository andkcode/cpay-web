// composables/useAuthApi.ts
import { ref } from 'vue'
import { useRuntimeConfig } from '#app'
import { $fetch } from 'ofetch'
import { useAuthStore, type TelegramUser } from '@/stores/useAuthStore'

/* ---------- Types (match original) ---------- */
interface IssueResponse {
  bearer: string
  expiresAt: number
}

interface BaseResponse<T> {
  status: string
  message?: string
  data?: T
  success?: boolean
}

interface SecureIssueRequest {
  telegramId: number
  timestamp: number
  signature: string
}

interface TokenStatusResponse {
  expired: boolean
}

/* ---------- Helper: base64 url encode & webcrypto HMAC ---------- */
const base64UrlEncode = (bytes: Uint8Array) => {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const generateSignature = async (data: string, secret: string): Promise<string> => {
  if (typeof window === 'undefined' || !('crypto' in window) || !crypto.subtle) {
    throw new Error('Web Crypto API unavailable')
  }
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data))
  return base64UrlEncode(new Uint8Array(sig))
}

/* ---------- useAuthApi composable ---------- */
export function useAuthApi() {
  const config = useRuntimeConfig()
  const auth = useAuthStore()
  const webApp = ref<any | null>(null)

  // Simple in-flight refresh lock to avoid refresh race conditions
  // When a refresh (re-issue) is running, other callers await this promise.
  let inFlightRefresh: Promise<boolean> | null = null

  /* ---------- Telegram WebApp init/detect ---------- */
  const initWebApp = async (): Promise<boolean> => {
    if (!process.client) return false
    // try to use vue-tg (preferred) otherwise fallback to global Telegram.WebApp
    try {
      const mod = await import('vue-tg').catch(() => null)
      if (mod && (mod as any).useWebApp) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        webApp.value = (mod as any).useWebApp()
      } else {
        // global fallback
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        webApp.value = (window as any)?.Telegram?.WebApp ?? null
      }
      return !!webApp.value
    } catch (err) {
      console.error('[useAuthApi] initWebApp error:', err)
      webApp.value = null
      return false
    }
  }

  const detectTelegramUser = async (): Promise<TelegramUser | null> => {
    if (!webApp.value) {
      await initWebApp()
    }
    const userFromWebApp = webApp.value?.initDataUnsafe?.user
    if (!userFromWebApp && auth.user) return auth.user
    if (!userFromWebApp) return null

    const mapped: TelegramUser = {
      id: userFromWebApp.id,
      first_name: userFromWebApp.first_name,
      last_name: userFromWebApp.last_name,
      username: userFromWebApp.username,
      language_code: userFromWebApp.language_code,
      is_premium: userFromWebApp.is_premium,
    }
    auth.setUser(mapped)
    return mapped
  }

  /* ---------- API calls (only allowed endpoints) ---------- */
  const requestJwt = async (telegramId: number): Promise<IssueResponse> => {
    if (!config.public.botSecret) {
      throw new Error('botSecret is not configured in runtime config')
    }
    const timestamp = Date.now()
    const data = `${telegramId}:${timestamp}`
    const signature = await generateSignature(data, config.public.botSecret)

    const body: SecureIssueRequest = { telegramId, timestamp, signature }

    const resp = await $fetch<BaseResponse<IssueResponse>>(
      `${config.public.apiBase}/auth/secure-jwt`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      }
    )

    if (!resp?.data) throw new Error(resp?.message || 'No data from /auth/secure-jwt')
    return resp.data
  }

  /**
   * issueSecureJwt:
   * - detect Telegram user (WebApp)
   * - request JWT from backend using HMAC signature
   * - store token in Pinia (memory + sessionStorage via store)
   */
  const issueSecureJwt = async (): Promise<IssueResponse> => {
    const u = await detectTelegramUser()
    if (!u) throw new Error('No Telegram user detected')
    const tokenData = await requestJwt(u.id)
    auth.setToken(tokenData.bearer)
    return tokenData
  }

  /**
   * fetchWithJwt:
   * - ensure token exists
   * - attempt refresh if token expired (uses checkToken endpoint)
   * - perform request with Authorization header
   *
   * Returns BaseResponse<T> (same contract you used)
   */
  const fetchWithJwt = async <T>(endpoint: string, opts: RequestInit = {}) => {
    let current = auth.getToken()
    if (!current) throw new Error('No JWT token available')

    // Try to refresh if expired — this function ensures single concurrent refresh via inFlightRefresh
    const refreshed = await refreshTokenIfNeeded()
    if (!refreshed) throw new Error('Token invalid and refresh failed')
    current = auth.getToken()
    if (!current) throw new Error('No JWT token available after refresh')

    return await $fetch<BaseResponse<T>>(`${config.public.apiBase}${endpoint}`, {
      ...opts,
      headers: {
        Authorization: `Bearer ${current}`,
        ...(opts.headers || {}),
      },
    })
  }

  /**
   * checkToken:
   * - Calls /auth/check-token
   * - **Important:** returns the raw contract `expired: boolean` (true = expired)
   *   This matches your existing API contract so the rest of the logic can treat true as 'expired'.
   */
  const checkToken = async (tokenToCheck: string): Promise<boolean> => {
    try {
      const resp = await $fetch<BaseResponse<TokenStatusResponse>>(
        `${config.public.apiBase}/auth/check-token`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: { token: tokenToCheck },
        }
      )
      // If API returns no data, assume expired (safer)
      return resp.data?.expired ?? true
    } catch (err) {
      console.error('[useAuthApi] checkToken error:', err)
      // on network/error assume token expired
      return true
    }
  }

  /**
   * refreshTokenIfNeeded:
   * - Avoids simultaneous refresh attempts by reusing `inFlightRefresh` promise
   * - If token expired -> calls issueSecureJwt() to obtain a new token
   * - Returns true when token is valid (either already valid or successfully refreshed)
   */
  const refreshTokenIfNeeded = async (): Promise<boolean> => {
    // If a refresh already in flight — wait for it
    if (inFlightRefresh) return inFlightRefresh

    const doRefresh = async (): Promise<boolean> => {
      try {
        const t = auth.getToken()
        if (!t) return false
        const expired = await checkToken(t)
        if (!expired) return true // token valid
        // expired === true -> reissue
        await issueSecureJwt()
        return true
      } catch (err) {
        console.error('[useAuthApi] refreshTokenIfNeeded failed:', err)
        auth.clearToken()
        return false
      } finally {
        inFlightRefresh = null
      }
    }

    inFlightRefresh = doRefresh()
    return inFlightRefresh
  }

  /* ---------- Logout / clear ---------- */
  const logout = async () => {
    // No server-side logout endpoint in allowed endpoints.
    // Clear only client state (token + user).
    auth.clearAuth()
  }

  return {
    // store accessors
    getToken: auth.getToken,
    setToken: auth.setToken,
    clearToken: auth.clearToken,
    isAuthenticated: auth.isAuthenticated,
    // webapp
    initWebApp,
    detectTelegramUser,
    // auth flows
    issueSecureJwt,
    refreshTokenIfNeeded,
    checkToken,
    fetchWithJwt,
    logout,
  }
}
