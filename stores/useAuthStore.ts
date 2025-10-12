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
}

const STORAGE_TOKEN_KEY = 'cpay_jwt' // sessionStorage key (per-tab)
const STORAGE_USER_KEY = 'cpay_telegram_user'

export const useAuthStore = defineStore('auth', () => {
  // In-memory reactive token + user (primary source)
  const token = ref<string | null>(null)
  const user = ref<TelegramUser | null>(null)

  // Load from sessionStorage on client init
  function hydrateFromSession() {
    if (!process.client) return
    try {
      const t = sessionStorage.getItem(STORAGE_TOKEN_KEY)
      token.value = t ?? null
      const u = sessionStorage.getItem(STORAGE_USER_KEY)
      user.value = u ? JSON.parse(u) : null
    } catch {
      token.value = null
      user.value = null
    }
  }

  // Persist helpers: write to sessionStorage (or remove)
  function setToken(t: string | null) {
    token.value = t
    if (!process.client) return
    try {
      if (t) sessionStorage.setItem(STORAGE_TOKEN_KEY, t)
      else sessionStorage.removeItem(STORAGE_TOKEN_KEY)
    } catch {
      // silent fail (quota/etc) - token still in memory
    }
  }

  function clearToken() {
    setToken(null)
  }

  function getToken(): string | null {
    // priority: in-memory token (always), fallback to sessionStorage (just in case)
    if (token.value) return token.value
    if (!process.client) return null
    const t = sessionStorage.getItem(STORAGE_TOKEN_KEY)
    if (t) {
      token.value = t
      return t
    }
    return null
  }

  function setUser(u: TelegramUser | null) {
    user.value = u
    if (!process.client) return
    try {
      if (u) sessionStorage.setItem(STORAGE_USER_KEY, JSON.stringify(u))
      else sessionStorage.removeItem(STORAGE_USER_KEY)
    } catch {
      // ignore
    }
  }

  function clearAuth() {
    setToken(null)
    setUser(null)
  }

  const isAuthenticated = computed(() => !!getToken())

  // initialize (call once client-side)
  if (process.client) {
    hydrateFromSession()
  }

  return {
    // state
    token,
    user,
    // methods
    hydrateFromSession,
    setToken,
    clearToken,
    getToken,
    setUser,
    clearAuth,
    // getters
    isAuthenticated,
  }
})
