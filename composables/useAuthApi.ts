// composables/useAuthApi.ts
import { ref } from 'vue'
import { useRuntimeConfig } from '#app'
import { $fetch } from 'ofetch'
import { useAuthStore, type TelegramUser } from '@/stores/useAuthStore'

/* ---------- Types (match original) ---------- */
interface IssueResponse {
  bearer: string
  expiresAt: number // assumed ms since epoch. If seconds -> multiply by 1000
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

  // constants
  const REFRESH_THRESHOLD_MS = 30_000 // если до истечения <= 30s -> рефрешим заранее
  const REFRESH_RETRY_COUNT = 2
  const REFRESH_RETRY_DELAY_MS = 700 // экспоненциальный бэк-офф можно добавить по необходимости

  /* ---------- Telegram WebApp init/detect ---------- */
  const initWebApp = async (): Promise<boolean> => {
    if (!process.client) return false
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

    if (!userFromWebApp) {
      console.warn('[detectTelegramUser] No Telegram user found in initDataUnsafe')
      return null
    }

    const mapped: TelegramUser = {
      id: userFromWebApp.id,
      first_name: userFromWebApp.first_name,
      last_name: userFromWebApp.last_name,
      username: userFromWebApp.username,
      language_code: userFromWebApp.language_code,
      is_premium: userFromWebApp.is_premium,
      photo_url: userFromWebApp.photo_url,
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
   *
   * Note: we assume IssueResponse.expiresAt is ms since epoch. If backend returns seconds -> multiply by 1000.
   */
  const issueSecureJwt = async (): Promise<IssueResponse> => {
    const u = await detectTelegramUser()
    if (!u) throw new Error('No Telegram user detected')
    const tokenData = await requestJwt(u.id)

    // If your backend returns seconds, uncomment:
    // const serverExpiresMs = tokenData.expiresAt * 1000
    const serverExpiresMs = tokenData.expiresAt // assume ms

    auth.setToken(tokenData.bearer, serverExpiresMs)
    return tokenData
  }

  /**
   * checkToken:
   * - Calls /auth/check-token
   * - returns true if token expired (matches your earlier contract)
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
      return resp.data?.expired ?? true
    } catch (err) {
      console.error('[useAuthApi] checkToken error:', err)
      // on network/error assume token expired so we attempt re-issue for safety
      return true
    }
  }

  /**
   * refreshTokenIfNeeded:
   * - Avoids simultaneous refresh attempts by reusing `inFlightRefresh` promise
   * - If token expired or near-expiry -> calls issueSecureJwt() to obtain a new token
   * - Returns true when token is valid (either already valid or successfully refreshed)
   */
  const refreshTokenIfNeeded = async (): Promise<boolean> => {
    if (inFlightRefresh) return inFlightRefresh

    const doRefresh = async (): Promise<boolean> => {
      try {
        // get current token
        const t = auth.getToken()
        if (!t) {
          // no token -> need to issue
          await issueSecureJwt()
          return !!auth.getToken()
        }

        // If we have server-provided expiresAt, use it to decide preemptive refresh
        const eAt = auth.getExpiresAt()
        const now = Date.now()
        if (eAt) {
          const msLeft = eAt - now
          if (msLeft > 0 && msLeft > REFRESH_THRESHOLD_MS) {
            // token still fresh (enough)
            return true
          }
          // else token is near expiry -> re-issue
        } else {
          // fallback to check-token endpoint
          const expired = await checkToken(t)
          if (!expired) return true
        }

        // try to re-issue with retries
        let attempts = 0
        while (attempts <= REFRESH_RETRY_COUNT) {
          try {
            await issueSecureJwt()
            // success if token present
            if (auth.getToken()) return true
          } catch (e) {
            console.warn('[useAuthApi] issueSecureJwt attempt failed', e)
            // wait before retry
            await new Promise((res) => setTimeout(res, REFRESH_RETRY_DELAY_MS * (attempts + 1)))
          }
          attempts++
        }

        // on failure: clear client state
        auth.clearToken()
        return false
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

  /**
   * fetchWithJwt:
   * - ensure token exists
   * - attempt refresh if token expired (uses checkToken endpoint or expiresAt)
   * - perform request with Authorization header
   * - on 401 -> try to refresh once and retry the request
   *
   * Returns BaseResponse<T>
   */
  const fetchWithJwt = async <T>(endpoint: string, opts: RequestInit = {}) => {
    const ok = await refreshTokenIfNeeded()
    if (!ok) throw new Error('Token invalid and refresh failed')

    const token = auth.getToken()
    if (!token) throw new Error('No JWT token available')

    const mergedOpts: RequestInit = {
      ...opts,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(opts.headers || {}),
      },
    }

    try {
      const base = config.public.apiBase
      const url = endpoint.startsWith('http') ? endpoint : `${base}${endpoint}`
      return await $fetch<BaseResponse<T>>(url, mergedOpts)
    } catch (err: any) {
      // if server returned 401 -> try to refresh and retry once
      const status = err?.status || (err?.response?.status)
      if (status === 401) {
        const refreshed = await refreshTokenIfNeeded()
        if (!refreshed) {
          auth.clearToken()
          throw new Error('Unauthorized and refresh failed')
        }
        const retriedToken = auth.getToken()
        if (!retriedToken) throw new Error('No token after refresh')

        // retry with new token
        const retryOpts: RequestInit = {
          ...opts,
          headers: {
            Authorization: `Bearer ${retriedToken}`,
            ...(opts.headers || {}),
          },
        }
        const base = config.public.apiBase
        const url = endpoint.startsWith('http') ? endpoint : `${base}${endpoint}`
        return await $fetch<BaseResponse<T>>(url, retryOpts)
      }
      // other errors -> rethrow
      throw err
    }
  }

  /* ---------- Logout / clear ---------- */
  const logout = async () => {
    // Clear only client state (token + user).
    // If you have server-side logout, call it here. We keep endpoints unchanged.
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
