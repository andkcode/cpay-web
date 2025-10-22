// stores/useAuthStore.ts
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
  /**
   * state:
   * token, expiresAt, user — единственные реактивные источники состояния
   * (минимально необходимые, чтобы избежать избыточной реактивности)
   */
  const token = ref<string | null>(null)
  const expiresAt = ref<number | null>(null)
  const user = ref<TelegramUser | null>(null)

  /* ------------------------ Helpers (local) --------------------- */

  function hydrateFromStorage(): void {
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

  function setToken(t: string | null, eAt: number | null = null): void {
    token.value = t
    expiresAt.value = eAt
    if (!process.client) return
    try {
      if (t !== null) localStorage.setItem(STORAGE_TOKEN_KEY, t)
      else localStorage.removeItem(STORAGE_TOKEN_KEY)

      if (eAt !== null) localStorage.setItem(STORAGE_EXPIRES_KEY, String(eAt))
      else localStorage.removeItem(STORAGE_EXPIRES_KEY)
    } catch {
      // silent fail: local copy still available in memory
    }
  }

  function clearToken(): void {
    setToken(null, null)
  }

  function getToken(): string | null {
    if (token.value) return token.value
    if (!process.client) return null
    try {
      const t = localStorage.getItem(STORAGE_TOKEN_KEY)
      if (t) {
        token.value = t
        const e = localStorage.getItem(STORAGE_EXPIRES_KEY)
        expiresAt.value = e ? Number(e) : null
        return t
      }
    } catch {
      // ignore
    }
    return null
  }

  function getExpiresAt(): number | null {
    return expiresAt.value
  }

  function setUser(u: TelegramUser | null): void {
    user.value = u
  }

  function getUser(): TelegramUser | null {
    return user.value
  }

  function clearAuth(): void {
    clearToken()
    setUser(null)
  }

  const isAuthenticated = computed<boolean>(() => !!getToken())

  /* Initialize from storage on client once (keeps behavior) */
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
