// composables/useAuthApi.ts
import { ref } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import type { TelegramUser, IssueResponse } from '@/stores/useAuthStore'
import { useRuntimeConfig } from '#app'

/**
 * useAuthApi
 * Unified authentication API layer for Telegram WebApp.
 * Handles JWT issue, refresh, and secure requests with automatic header attachment.
 */
export function useAuthApi() {
  const auth = useAuthStore()
  const config = useRuntimeConfig()
  const webApp = ref<any>(null)

  /**
   * Initialize Telegram WebApp on client.
   */
  const initWebApp = async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false
    try {
      // Telegram WebApp SDK global
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      webApp.value = window?.Telegram?.WebApp || null
      if (!webApp.value?.initDataUnsafe?.user) {
        console.warn('[useAuthApi] Telegram WebApp user not found.')
        return false
      }
      return true
    } catch (err) {
      console.error('[useAuthApi] initWebApp error:', err)
      return false
    }
  }

  /**
   * Issue a new JWT for Telegram user (via backend `/auth/issue`)
   */
  const issueSecureJwt = async (): Promise<IssueResponse | null> => {
    try {
      const user: TelegramUser | undefined = webApp.value?.initDataUnsafe?.user
      if (!user) throw new Error('Telegram user not found')

      const res = await $fetch<IssueResponse>(`${config.public.apiBase}/auth/issue`, {
        method: 'POST',
        body: { telegram_id: user.id, username: user.username },
      })

      if (!res?.token) throw new Error('No token returned')

      auth.setToken(res.token)
      auth.setUser(user)
      return res
    } catch (err) {
      console.error('[useAuthApi] issueSecureJwt error:', err)
      return null
    }
  }

  /**
   * Refresh JWT if expired (via backend `/auth/refresh`)
   */
  const refreshTokenIfNeeded = async (): Promise<boolean> => {
    const token = auth.getToken()
    if (!token) return false

    if (!auth.isTokenExpired()) {
      return true // still valid
    }

    try {
      const res = await $fetch<IssueResponse>(`${config.public.apiBase}/auth/refresh`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (!res?.token) throw new Error('No new token returned')

      auth.setToken(res.token)
      return true
    } catch (err) {
      console.error('[useAuthApi] refreshTokenIfNeeded error:', err)
      auth.clearAuth()
      return false
    }
  }

  /**
   * Secure fetch wrapper with JWT support
   */
  async function fetchWithJwt<T = any>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const baseUrl = useRuntimeConfig().public.apiBase
    const token = auth.getToken()

    if (!token) throw new Error('No token available')

    // Try refresh if needed
    await refreshTokenIfNeeded()

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      Authorization: `Bearer ${auth.getToken()}`,
    }

    const url = `${baseUrl}${endpoint}`

    try {
      const res = await $fetch<T>(url, {
        ...options,
        headers,
      })
      return res
    } catch (err: any) {
      console.error('[useAuthApi] fetchWithJwt error:', err)
      if (err?.response?.status === 401) {
        auth.clearAuth()
      }
      throw err
    }
  }

  /**
   * ✅ Return proper boolean for auth state
   * (fixes `.value` mismatch issue)
   */
  const isAuthenticated = (): boolean => {
    return !!auth.getToken() && !auth.isTokenExpired()
  }

  /**
   * Hydrate token from sessionStorage (client only)
   */
  const hydrateAuthFromSession = (): boolean => {
    if (typeof window === 'undefined') return false
    const token = sessionStorage.getItem('jwt')
    if (token) {
      auth.setToken(token)
      return true
    }
    return false
  }

  return {
    // Public methods
    initWebApp,
    issueSecureJwt,
    refreshTokenIfNeeded,
    fetchWithJwt,

    // Auth state helpers
    isAuthenticated,
    hydrateAuthFromSession,
  }
}
