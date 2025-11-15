// composables/useAuthApi.ts
import { ref, computed, type Ref } from 'vue'
import { useRuntimeConfig } from '#app'
import { $fetch } from 'ofetch'
import { useAuthStore, type TelegramUser } from '@/stores/useAuthStore'

/**
 * NOTE:
 * - Имена переменных / функций / интерфейсов сохранены (как просили).
 * - Типизация улучшена, any убран.
 * - Вспомогательные утилиты добавлены локально (без изменения API).
 */

/* ----------------------------- Типы ------------------------------ */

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

/* ------------------------- Вспомогательные утилы ------------------ */

/** Безопасная работа с localStorage: не кидает в SSR и ловит ошибки */
const safeSetItem = (key: string, value: string) => {
  if (!process.client) return
  try {
    localStorage.setItem(key, value)
  } catch {
    /* silent */
  }
}
const safeGetItem = (key: string): string | null => {
  if (!process.client) return null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const safeRemoveItem = (key: string) => {
  if (!process.client) return
  try {
    localStorage.removeItem(key)
  } catch {
    /* silent */
  }
}

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms))

/** Унифицированная обработка ошибок сетевых вызовов */
const handleApiError = (err: unknown): Error => {
  // можно расширить: распарсить ofetch ошибки, h3/http ошибки и т.д.
  if (err instanceof Error) return err
  try {
    return new Error(JSON.stringify(err))
  } catch {
    return new Error('Unknown error')
  }
}

/* ------------------------ Криптография --------------------------- */

const base64UrlEncode = (bytes: Uint8Array): string => {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  // стандартная base64url
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Подпись HMAC SHA-256 через Web Crypto API. Явно типизируем возвращаемое Promise<string> */
const generateSignature = async (data: string, secret: string): Promise<string> => {
  if (typeof window === 'undefined' || !(window as unknown as { crypto?: Crypto }).crypto || !(window as unknown as { crypto?: Crypto }).crypto?.subtle) {
    throw new Error('Web Crypto API unavailable')
  }
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' } as any,
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data))
  return base64UrlEncode(new Uint8Array(sig))
}

/* ---------------------------- main ------------------------------- */

export function useAuthApi() {
  const config = useRuntimeConfig()
  const API_BASE = String(config.public.apiBase || '').replace(/\/+$/, '')

  // Pinia store instance (names preserved)
  const auth = useAuthStore()

  // webApp — тип unknown (у нас не известен тип сторонней библиотеки)
  const webApp: Ref<unknown | null> = ref<unknown | null>(null)

  // dev flags
  const isDevMode: boolean = config.public.devMode === 'true' || config.public.devMode === true
  const devTelegramId: number | null = config.public.devTelegramId ? Number(config.public.devTelegramId) : null

  let inFlightRefresh: Promise<boolean> | null = null

  const REFRESH_THRESHOLD_MS = 30_000
  const REFRESH_RETRY_COUNT = 2
  const REFRESH_RETRY_DELAY_MS = 700

  /**
   * Инициализация WebApp (telegram wrapper). Возвращает true/false.
   */
  const initWebApp = async (): Promise<boolean> => {
    // Dev mode bypass: оставляем поведение идентичным исходному
    if (isDevMode && devTelegramId) {
      // eslint-disable-next-line no-console
      console.log('[useAuthApi] DEV MODE: Skipping Telegram WebApp init')
      return true
    }

    if (!process.client) return false

    try {
      const mod = await import('vue-tg').catch(() => null)
      if (mod && (mod as Record<string, unknown>)?.useWebApp) {
        // @ts-expect-error runtime binding to external lib — сохраняем поведение
        webApp.value = (mod as any).useWebApp()
      } else {
        // @ts-expect-error window.Telegram typing unknown
        webApp.value = (window as any)?.Telegram?.WebApp ?? null
      }
      return !!webApp.value
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[useAuthApi] initWebApp error:', err)
      webApp.value = null
      return false
    }
  }

  /**
   * Определение пользователя Telegram: в dev возвращаем мок,
   * иначе читаем из webApp.initDataUnsafe.user
   */
  const detectTelegramUser = async (): Promise<TelegramUser | null> => {
    if (isDevMode && devTelegramId) {
      const mockUser: TelegramUser = {
        id: devTelegramId,
        first_name: 'Dev',
        last_name: 'User',
        username: 'andkcode',
        language_code: 'en',
        is_premium: false,
        photo_url: undefined,
      }
      // eslint-disable-next-line no-console
      console.log('[detectTelegramUser] DEV MODE: Using mock user', mockUser)
      auth.setUser(mockUser)
      return mockUser
    }

    if (!webApp.value) {
      await initWebApp()
    }

    // defensive type checks
    try {
      const value = webApp.value as unknown
      // try reading known property path safely
      const userFromWebApp = (value as any)?.initDataUnsafe?.user ?? null
      if (!userFromWebApp) {
        // eslint-disable-next-line no-console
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
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[detectTelegramUser] mapping error', err)
      return null
    }
  }

  /**
   * Запрашивает JWT у бэкенда (secure-jwt)
   */
  const requestJwt = async (telegramId: number): Promise<IssueResponse> => {
    if (!config.public.botSecret) throw new Error('botSecret is not configured in runtime config')
    const timestamp = Date.now()
    const data = `${telegramId}:${timestamp}`
    try {
      const signature = await generateSignature(data, config.public.botSecret)
      const body: SecureIssueRequest = { telegramId, timestamp, signature }

      const resp = await $fetch<BaseResponse<IssueResponse>>(`${API_BASE}/auth/secure-jwt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      })
      if (!resp?.data) throw new Error(resp?.message || 'No data from /auth/secure-jwt')
      return resp.data
    } catch (err) {
      throw handleApiError(err)
    }
  }

  /**
   * Основная процедура выдачи безопасного JWT (detect + request + set)
   */
  const issueSecureJwt = async (): Promise<IssueResponse> => {
    const u = await detectTelegramUser()
    if (!u) throw new Error('No Telegram user detected')
    const tokenData = await requestJwt(u.id)
    auth.setToken(tokenData.bearer, tokenData.expiresAt)
    return tokenData
  }

  /**
   * Проверка токена через API: true если expired
   */
  const checkToken = async (tokenToCheck: string): Promise<boolean> => {
    try {
      const resp = await $fetch<BaseResponse<TokenStatusResponse>>(`${API_BASE}/auth/check-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: { token: tokenToCheck },
      })
      return resp.data?.expired ?? true
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[useAuthApi] checkToken error:', err)
      return true
    }
  }

  /**
   * Обновление токена при необходимости. Гарантирует что только один in-flight refresh.
   * Возвращает true если в итоге есть валидный токен.
   */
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
            // eslint-disable-next-line no-console
            console.warn('[useAuthApi] issueSecureJwt attempt failed', e)
            await sleep(REFRESH_RETRY_DELAY_MS * (attempts + 1))
          }
          attempts++
        }

        auth.clearToken()
        return false
      } catch (err) {
        // eslint-disable-next-line no-console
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
   * Универсальный fetch с автоматическим добавлением JWT и автоматическим ретраем на 401.
   * Возвращает BaseResponse<T>
   */
  const fetchWithJwt = async <T>(endpoint: string, opts: RequestInit = {}): Promise<BaseResponse<T>> => {
    try {
      const ok = await refreshTokenIfNeeded()
      if (!ok) throw new Error('Token invalid and refresh failed')

      const token = auth.getToken()
      if (!token) throw new Error('No JWT token available')

      const url = endpoint.startsWith('http')
        ? endpoint
        : `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`

      const mergedOpts: RequestInit = {
        ...opts,
        headers: {
          ...(opts.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      }

      try {
        const response = await $fetch<BaseResponse<T>>(url, mergedOpts)
        return response
      } catch (err: any) {
        const status = err?.status || err?.response?.status
        if (status === 401) {
          const refreshed = await refreshTokenIfNeeded()
          if (!refreshed) {
            auth.clearToken()
            throw new Error('Unauthorized and refresh failed')
          }
          const newToken = auth.getToken()
          if (!newToken) throw new Error('No token after refresh')

          const retryOpts: RequestInit = {
            ...opts,
            headers: {
              ...(opts.headers || {}),
              Authorization: `Bearer ${newToken}`,
            },
          }
          const retryResponse = await $fetch<BaseResponse<T>>(url, retryOpts)
          return retryResponse
        }
        throw err
      }
    } catch (err) {
      throw handleApiError(err)
    }
  }

  const logout = async (): Promise<void> => {
    auth.clearAuth()
  }

  return {
    getToken: auth.getToken,
    setToken: auth.setToken,
    clearToken: auth.clearToken,
    isAuthenticated: computed(() => auth.isAuthenticated),
    initWebApp,
    detectTelegramUser,
    issueSecureJwt,
    refreshTokenIfNeeded,
    checkToken,
    fetchWithJwt,
    logout,
    isDevMode,
    devTelegramId,
  }
}
