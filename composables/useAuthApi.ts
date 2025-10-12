// composables/useAuthApi.ts
import { ref } from 'vue'
import { useRuntimeConfig } from '#app'
import { $fetch } from 'ofetch'
import type { Ref } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'

/** --- Types --- */
interface IssueResponse {
  bearer: string
  expiresAt: number
}

interface BaseResponse<T = any> {
  status: string
  message?: string
  data?: T
  success?: boolean
}

interface TelegramUser {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  language_code?: string
  is_premium?: boolean
}

interface SecureIssueRequest {
  telegramId: number
  timestamp: number
  signature: string
}

interface TokenCheckRequest {
  token: string
}

interface TokenStatusResponse {
  expired: boolean
}

/**
 * useAuthApi - адаптированный под Pinia store
 * - использует useAuthStore для хранения токена (в памяти + sessionStorage)
 * - не использует cookie / localStorage
 * - SSR-friendly
 */
export function useAuthApi() {
  const config = useRuntimeConfig()
  const auth = useAuthStore()

  // local reactive telegram user (optional)
  const telegramUser: Ref<TelegramUser | null> = ref(null)
  // webApp wrapper (vue-tg) lazy
  const webApp = ref<any>(null)

  // ==== storage initialization (client-only) ====
  if (process.client) {
    // restore token from sessionStorage (if present) - idempotent
    auth.hydrateFromSession().catch((e) => {
      // eslint-disable-next-line no-console
      console.warn('hydrateFromSession error', e)
    })

    // restore telegramUser (sessionStorage per-tab)
    try {
      const raw = sessionStorage.getItem('cpay_telegram_user_v1')
      if (raw) {
        telegramUser.value = JSON.parse(raw)
      }
    } catch (e) {
      // ignore
    }
  }

  // ==== Telegram WebApp helpers ====
  const initWebApp = async (): Promise<boolean> => {
    if (webApp.value) return true
    try {
      const { useWebApp } = await import('vue-tg')
      webApp.value = useWebApp()
      if (!webApp.value?.initDataUnsafe) {
        // eslint-disable-next-line no-console
        console.error('WebApp init failed - no initDataUnsafe')
        return false
      }
      return true
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Telegram WebApp init error:', err)
      return false
    }
  }

  const detectTelegramUser = async (): Promise<TelegramUser | null> => {
    if (!webApp.value) await initWebApp()
    const user = webApp.value?.initDataUnsafe?.user
    if (!user && telegramUser.value) return telegramUser.value
    if (!user) return null

    telegramUser.value = {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      username: user.username,
      language_code: user.language_code,
    }

    if (process.client) {
      try {
        sessionStorage.setItem('cpay_telegram_user_v1', JSON.stringify(telegramUser.value))
      } catch (e) {
        // ignore
      }
    }

    return telegramUser.value
  }

  // ==== crypto/signature helper ====
  const base64UrlEncode = (bytes: Uint8Array) => {
    let binary = ''
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
  }

  const generateSignature = async (data: string, secret: string): Promise<string> => {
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

  // ==== API calls ====
  const requestJwt = async (telegramId: number): Promise<IssueResponse> => {
    const timestamp = Date.now()
    const data = `${telegramId}:${timestamp}`
    const signature = await generateSignature(data, config.public.botSecret)

    const body: SecureIssueRequest = { telegramId, timestamp, signature }

    const response = await $fetch<BaseResponse<IssueResponse>>(
      `${config.public.apiBase}/auth/secure-jwt`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }
    )

    if (!response?.data) throw new Error(response?.message || 'Issue JWT failed')
    return response.data
  }

  const issueSecureJwt = async (): Promise<IssueResponse> => {
    const user = await detectTelegramUser()
    if (!user) throw new Error('No Telegram user detected')
    const tokenData = await requestJwt(user.id)
    await auth.setToken(tokenData.bearer)
    return tokenData
  }

  // check token expiration via server endpoint
  const checkToken = async (tokenToCheck: string): Promise<boolean> => {
    try {
      const response = await $fetch<BaseResponse<TokenStatusResponse>>(
        `${config.public.apiBase}/auth/check-token`,
        {
          method: 'POST',
          body: { token: tokenToCheck },
          headers: { 'Content-Type': 'application/json' },
        }
      )
      // response.data.expired === true means expired
      return !!response.data?.expired
    } catch (error) {
      // network/server error -> treat as expired to be safe
      // eslint-disable-next-line no-console
      console.warn('Token check failed:', error)
      return true
    }
  }

  // Try refresh token (issue new secure jwt) if token is expired
  const refreshTokenIfNeeded = async (): Promise<boolean> => {
    const current = auth.getToken()
    if (!current) return false
    const expired = await checkToken(current)
    if (!expired) return true
    try {
      await issueSecureJwt()
      return true
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('Token refresh failed:', e)
      // clear on failure
      await auth.clearToken()
      return false
    }
  }

  // Logout - clear token and local telegram user (session-only)
  const logout = async () => {
    await auth.clearToken()
    telegramUser.value = null
    if (process.client) {
      try {
        sessionStorage.removeItem('cpay_telegram_user_v1')
      } catch (e) {
        // ignore
      }
    }
  }

  // ==== fetch helper with auto refresh on 401 ====
  type FetchOptions = {
    method?: string
    body?: any
    params?: Record<string, any>
    headers?: Record<string, string>
    // any other ofetch options are allowed — but keep minimal typings
    [k: string]: any
  }

  const fetchWithJwt = async <T = any>(endpoint: string, options: FetchOptions = {}): Promise<BaseResponse<T>> => {
    // ensure token loaded from store (store hydrated on client startup)
    const token = auth.getToken()
    if (!token) throw new Error('No JWT token available')

    try {
      const res = await $fetch<BaseResponse<T>>(`${config.public.apiBase}${endpoint}`, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      })
      return res
    } catch (err: any) {
      // If 401/403 -> try refresh once and retry
      const status = err?.response?.status || err?.status
      if (status === 401 || status === 403) {
        const refreshed = await refreshTokenIfNeeded()
        if (refreshed) {
          const newToken = auth.getToken()
          if (!newToken) throw new Error('Token disappeared after refresh')
          // retry once
          const retry = await $fetch<BaseResponse<T>>(`${config.public.apiBase}${endpoint}`, {
            ...options,
            headers: {
              ...(options.headers || {}),
              Authorization: `Bearer ${newToken}`,
            },
          })
          return retry
        }
      }
      // rethrow original
      throw err
    }
  }

  return {
    // store-backed token helpers (thin wrappers)
    getToken: () => auth.getToken(),
    setToken: (t: string) => auth.setToken(t),
    clearToken: () => auth.clearToken(),
    isAuthenticated: () => auth.isAuthenticated,
    // api
    issueSecureJwt,
    checkToken,
    refreshTokenIfNeeded,
    fetchWithJwt,
    logout,
    // telegram user
    telegramUser,
    detectTelegramUser,
  }
}
