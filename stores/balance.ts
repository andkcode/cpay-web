// balance.ts
import { ref } from 'vue'
import { $fetch } from 'ofetch'
import { useRuntimeConfig } from '#app'
import { useAuthStore } from '~/stores/useAuth' // <-- ваш готовый stores/useAuth.ts

/**
 * useBalanceApi
 *
 * - Минималистичный, быстро выполняющийся модуль для вызова защищённого endpoint'а /balance
 * - Не использует cookies
 * - Берёт JWT только из memory store (Pinia) — дубль в sessionStorage обеспечивает восстановление после reload
 * - Автоматически подставляет Authorization: Bearer <token>
 * - При отсутствии/истечении токена — инициирует событие повторной авторизации (tg:auth-required)
 * - Обрабатывает 401 от API: очищает токен и уведомляет приложение
 *
 * Особенности реализации:
 * - Не создаёт лишних реактивных связей и не создаёт долгоживущих таймеров
 * - Не ждёт "автоматического" реаутентифицирования — инициирует сигнал, чтобы UI / Telegram WebApp обработал flow
 */

interface ApiErrorShape {
  status?: number
  message?: string
  [k: string]: any
}

export function useBalanceApi() {
  const config = useRuntimeConfig()
  const auth = useAuthStore()

  // lightweight local state for request status (optional, reactive only if UI needs it)
  const loading = ref(false)
  const lastError = ref<ApiErrorShape | null>(null)

  // Ensure store tried to restore token from sessionStorage (harmless if already called in the store)
  // This is synchronous and cheap.
  if (typeof window !== 'undefined') {
    try {
      auth.restoreFromSession()
    } catch {
      // ignore — restoreFromSession is defensive already
    }
  }

  /**
   * fetchWithAuth
   * - attaches Authorization header when token present
   * - if no token or expired -> emits tg:auth-required and throws a controlled error
   * - on 401 response -> clears token, emits auth required, throws
   *
   * Note: не пытаемся автоматически "refresh" токена здесь, потому что:
   * - Ваш auth store не содержит механизма refresh в предоставленном коде (и вы просили не менять auth.ts)
   * - В Telegram WebApp подход обычно: инициировать повторную авторизацию через телеграм-виджет / back-end flow
   */
  async function fetchWithAuth<T = any>(input: string, init: RequestInit = {}): Promise<T> {
    // minimal preparation
    lastError.value = null

    // if no token or expired -> signal to app that auth required
    const hasToken = !!auth.token
    const isValid = auth.isAuthenticated // computed ref from store

    if (!hasToken || !isValid) {
      // ask the surrounding app (or Telegram WebApp) to re-authenticate the user
      auth.emitAuthRequired()
      const err = { status: 401, message: 'auth_required' }
      lastError.value = err
      throw err
    }

    // build headers (do not mutate init.headers directly if it's Headers instance)
    const headers: Record<string, string> = {}
    // copy any user-supplied headers
    if (init.headers) {
      // support Headers, array, or plain object
      if (init.headers instanceof Headers) {
        init.headers.forEach((v, k) => (headers[k] = v))
      } else if (Array.isArray(init.headers)) {
        init.headers.forEach(([k, v]) => (headers[k] = v))
      } else {
        Object.assign(headers, init.headers as Record<string, string>)
      }
    }

    headers['Authorization'] = `Bearer ${auth.token}`
    // prefer JSON in/out for speed & predictability
    if (!headers['Accept']) headers['Accept'] = 'application/json'

    loading.value = true
    try {
      // using ofetch $fetch to keep bundle small / aligned with Nuxt or similar stacks
      const res = await $fetch<T>(input, {
        method: init.method as any,
        // $fetch accepts `headers` and will throw on non-2xx by default; we want to catch those
        headers,
        body: init.body,
        // pass through other fetch options as needed
        // note: keep options minimal for speed
      })
      return res
    } catch (e: any) {
      // Normalize error shape
      const status = e?.status || e?.response?.status || (e?.name === 'FetchError' ? 500 : undefined)
      const message = e?.message || String(e)
      lastError.value = { status, message, raw: e }

      // If unauthorized, clear token and ask for auth again (this triggers tg:auth-required from store)
      if (status === 401 || status === 403) {
        // clearToken will persist removal to sessionStorage and emit auth-required
        try {
          auth.clearToken()
        } catch {
          // ignore any errors while clearing
        }
      }

      throw lastError.value
    } finally {
      loading.value = false
    }
  }

  /**
   * getBalances
   * - high-level wrapper for GET /balance
   * - returns backend result or throws structured error
   */
  async function getBalances() {
    const url = `${config.public.apiBase.replace(/\/$/, '')}/balance`
    try {
      const data = await fetchWithAuth(url, { method: 'GET' })
      return data
    } catch (err: any) {
      // already normalized inside fetchWithAuth
      // For consumer convenience, return a predictable shape
      return { success: false, error: err?.message ?? 'unknown_error' }
    }
  }

  return {
    // API
    getBalances,

    // state (reactive, but minimal)
    loading,
    lastError,
  }
}
