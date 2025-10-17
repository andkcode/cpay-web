import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface TelegramUser {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  language_code?: string
  is_premium?: boolean
  photo_url?: string
}

const STORAGE_TOKEN_KEY = 'cpay_jwt' // localStorage key (persistent)
const STORAGE_EXPIRES_KEY = 'cpay_jwt_expires'

export const useAuthStore = defineStore('auth', () => {
  // In-memory reactive token + user (primary source)
  const token = ref<string | null>(null)
  const expiresAt = ref<number | null>(null)
  const user = ref<TelegramUser | null>(null)

  // Load from localStorage on client init
  function hydrateFromStorage() {
    if (!process.client) return
    try {
      const t = localStorage.getItem(STORAGE_TOKEN_KEY)
      token.value = t ?? null
      const e = localStorage.getItem(STORAGE_EXPIRES_KEY)
      expiresAt.value = e ? Number(e) : null
    } catch {
      token.value = null
      expiresAt.value = null
    }
  }

  // Persist helpers: write to localStorage (or remove)
  function setToken(t: string | null, eAt: number | null = null) {
    token.value = t
    expiresAt.value = eAt
    if (!process.client) return
    try {
      if (t !== null) localStorage.setItem(STORAGE_TOKEN_KEY, t)
      else localStorage.removeItem(STORAGE_TOKEN_KEY)

      if (eAt !== null) localStorage.setItem(STORAGE_EXPIRES_KEY, String(eAt))
      else localStorage.removeItem(STORAGE_EXPIRES_KEY)
    } catch {
      // silent fail (quota/etc) - token still in memory
    }
  }

  function clearToken() {
    setToken(null, null)
  }

  function getToken(): string | null {
    if (token.value) return token.value
    if (!process.client) return null
    const t = localStorage.getItem(STORAGE_TOKEN_KEY)
    if (t) {
      token.value = t
      const e = localStorage.getItem(STORAGE_EXPIRES_KEY)
      expiresAt.value = e ? Number(e) : null
      return t
    }
    return null
  }

  function getExpiresAt(): number | null {
    return expiresAt.value
  }

  function setUser(u: TelegramUser | null) {
    user.value = u
  }

  function getUser(): TelegramUser | null {
    return user.value
  }
  function clearAuth() {
    clearToken()
    setUser(null)
  }

  const isAuthenticated = computed(() => !!getToken())

  // initialize once on client
  if (process.client) {
    hydrateFromStorage()
  }

  return {
    token,
    expiresAt,
    user,
    hydrateFromStorage,
    setToken,
    clearToken,
    getUser,
    getToken,
    getExpiresAt,
    setUser,
    clearAuth,
    isAuthenticated,
  }
})
