// composables/useAuthApi.ts
import { ref } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useRuntimeConfig } from '#app'
import { $fetch } from 'ofetch'

export function useAuthApi() {
  const auth = useAuthStore()
  const config = useRuntimeConfig()
  const webApp = ref<any>(null)

  // Инициализация Telegram WebApp
  const initWebApp = async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false
    try {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      webApp.value = window?.Telegram?.WebApp
      if (!webApp.value?.initDataUnsafe?.user) return false
      return true
    } catch (err) {
      console.error('[useAuthApi] initWebApp error:', err)
      return false
    }
  }

  // Получить пользователя из WebApp
  const detectTelegramUser = (): any | null => {
    return webApp.value?.initDataUnsafe?.user || auth.user || null
  }

  // Выдать новый JWT
  const issueSecureJwt = async (): Promise<any | null> => {
    try {
      const user = detectTelegramUser()
      if (!user) throw new Error('Telegram user not found')

      const res = await $fetch(`${config.public.apiBase}/auth/issue`, {
        method: 'POST',
        body: { telegram_id: user.id, username: user.username },
      })

      if (!res?.token) throw new Error('No token returned')

      await auth.setToken(res.token)
      await auth.setUser(user)
      return res
    } catch (err) {
      console.error('[useAuthApi] issueSecureJwt error:', err)
      return null
    }
  }

  // Проверка и обновление токена
  const refreshTokenIfNeeded = async (): Promise<boolean> => {
    const token = auth.getToken()
    if (!token) return false

    try {
      const res = await $fetch(`${config.public.apiBase}/auth/refresh`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res?.token) throw new Error('No new token returned')

      await auth.setToken(res.token)
      return true
    } catch (err) {
      console.error('[useAuthApi] refreshTokenIfNeeded error:', err)
      await auth.clearAuth()
      return false
    }
  }

  // Fetch с JWT
  const fetchWithJwt = async <T = any>(endpoint: string, options: RequestInit = {}): Promise<T> => {
    let token = auth.getToken()
    if (!token) throw new Error('No token available')

    // Попытка обновления
    await refreshTokenIfNeeded()
    token = auth.getToken()!

    return await $fetch<T>(`${config.public.apiBase}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    })
  }

  return {
    initWebApp,
    detectTelegramUser,
    issueSecureJwt,
    refreshTokenIfNeeded,
    fetchWithJwt,
  }
}
