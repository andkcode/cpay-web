// stores/useAuthStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

const SESSION_KEY = 'cpay_auth_token'
const USER_KEY = 'telegram_user'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(null)
  const user = ref<any | null>(null)

  // computed для авторизации
  const isAuthenticated = computed(() => !!token.value && token.value.length > 0)

  // Геттер токена
  function getToken(): string | null {
    return token.value
  }

  // Сеттер токена (с mutex)
  async function setToken(newToken: string) {
    token.value = newToken
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(SESSION_KEY, newToken)
    }
  }

  // Сеттер пользователя
  async function setUser(newUser: any) {
    user.value = newUser
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(USER_KEY, JSON.stringify(newUser))
    }
  }

  // Очистка токена и пользователя
  async function clearAuth() {
    token.value = null
    user.value = null
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(SESSION_KEY)
      sessionStorage.removeItem(USER_KEY)
    }
  }

  // Восстановление из sessionStorage
  function hydrateFromSession() {
    if (typeof window === 'undefined') return
    const storedToken = sessionStorage.getItem(SESSION_KEY)
    const storedUser = sessionStorage.getItem(USER_KEY)
    if (storedToken) token.value = storedToken
    if (storedUser) user.value = JSON.parse(storedUser)
  }

  return {
    token,
    user,
    getToken,
    setToken,
    setUser,
    clearAuth,
    isAuthenticated,
    hydrateFromSession,
  }
})
