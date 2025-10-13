import { ref } from 'vue'
import { useRuntimeConfig } from '#app'
import { $fetch } from 'ofetch'
import { useAuthStore, type TelegramUser } from '@/stores/useAuthStore'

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

export function useAuthApi() {
  const config = useRuntimeConfig()
  const auth = useAuthStore()
  const webApp = ref<any | null>(null)

  let inFlightRefresh: Promise<boolean> | null = null

  const REFRESH_THRESHOLD_MS = 30_000
  const REFRESH_RETRY_COUNT = 2
  const REFRESH_RETRY_DELAY_MS = 700

  const initWebApp = async (): Promise<boolean> => {
    if (!process.client) return false
    try {
      const mod = await import('vue-tg').catch(() => null)
      if (mod && (mod as any).useWebApp) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        webApp.value = (mod as any).useWebApp()
      } else {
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

  const issueSecureJwt = async (): Promise<IssueResponse> => {
    const u = await detectTelegramUser()
    if (!u) throw new Error('No Telegram user detected')
    const tokenData = await requestJwt(u.id)

    const serverExpiresMs = tokenData.expiresAt
    auth.setToken(tokenData.bearer, serverExpiresMs)
    return tokenData
  }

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
      return true
    }
  }

  const refreshTokenIfNeeded = async (): Promise<boolean> => {
    if (inFlightRefresh) return inFlightRefresh

    const doRefresh = async (): Promise<boolean> => {
      try {
        const t = auth.getToken()
        if (!t) {
          await issueSecureJwt()
          return !!auth.getToken()
        }

        const eAt = auth.getExpiresAt()
        const now = Date.now()
        if (eAt) {
          const msLeft = eAt - now
          if (msLeft > 0 && msLeft > REFRESH_THRESHOLD_MS) return true
        } else {
          const expired = await checkToken(t)
          if (!expired) return true
        }

        let attempts = 0
        while (attempts <= REFRESH_RETRY_COUNT) {
          try {
            await issueSecureJwt()
            if (auth.getToken()) return true
          } catch (e) {
            console.warn('[useAuthApi] issueSecureJwt attempt failed', e)
            await new Promise((res) => setTimeout(res, REFRESH_RETRY_DELAY_MS * (attempts + 1)))
          }
          attempts++
        }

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
      const status = err?.status || err?.response?.status
      if (status === 401) {
        const refreshed = await refreshTokenIfNeeded()
        if (!refreshed) {
          auth.clearToken()
          throw new Error('Unauthorized and refresh failed')
        }
        const retriedToken = auth.getToken()
        if (!retriedToken) throw new Error('No token after refresh')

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
      throw err
    }
  }

  const logout = async () => {
    auth.clearAuth()
  }

  return {
    getToken: auth.getToken,
    setToken: auth.setToken,
    clearToken: auth.clearToken,
    isAuthenticated: auth.isAuthenticated,
    initWebApp,
    detectTelegramUser,
    issueSecureJwt,
    refreshTokenIfNeeded,
    checkToken,
    fetchWithJwt,
    logout,
  }
}
