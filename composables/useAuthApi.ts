// composables/useAuthApi.ts
import { ref } from 'vue'
import { useAuthStore } from '~/stores/auth'
import type { TelegramUser, IssueResponse } from '~/stores/auth'

export function useAuthApi() {
  const authStore = useAuthStore()

  const webApp = ref<any>(null)

  /**
   * Инициализация Telegram WebApp (только на клиенте)
   */
  const initWebApp = async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false
    try {
      const { useWebApp } = await import('vue-tg')
      webApp.value = useWebApp()
      if (!webApp.value?.initDataUnsafe) {
        console.error('WebApp init failed - no initDataUnsafe')
        return false
      }
      return true
    } catch (err) {
      console.error('Telegram WebApp init error:', err)
      return false
    }
  }

  /**
   * Определение пользователя из Telegram WebApp
   */
  const detectTelegramUser = async (): Promise<TelegramUser | null> => {
    if (!webApp.value) await initWebApp()
    const user = webApp.value?.initDataUnsafe?.user
    if (!user && authStore.telegramUser) {
      return authStore.telegramUser
    }
    if (!user) return null

    const telegramUser: TelegramUser = {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      username: user.username,
      language_code: user.language_code,
    }

    // Сохраняем в Pinia store
    authStore.telegramUser = telegramUser
    return telegramUser
  }

  /**
   * Получение JWT через backend (HttpOnly cookie)
   */
  const issueSecureJwt = async (): Promise<IssueResponse> => {
    await detectTelegramUser()
    return authStore.issueSecureJwt()
  }

  /**
   * Проверка валидности токена на backend
   */
  const checkToken = async (): Promise<boolean> => {
    return authStore.checkToken()
  }

  /**
   * Обёртка для запросов к API с авторизацией
   */
  const fetchWithJwt = async <T>(endpoint: string) => {
    return authStore.fetchWithAuth<T>(endpoint)
  }

  return {
    issueSecureJwt,
    checkToken,
    fetchWithJwt,
    telegramUser: authStore.telegramUser,
    isAuthenticated: authStore.isAuthenticated,
    detectTelegramUser,
  }
}
