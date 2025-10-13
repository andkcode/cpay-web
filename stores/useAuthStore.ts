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

const STORAGE_TOKEN_KEY = 'cpay_jwt'
const STORAGE_EXPIRES_KEY = 'cpay_jwt_expires'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(null)
  const expiresAt = ref<number | null>(null)
  const user = ref<TelegramUser | null>(null)

  /* ---------- Hydration: JWT only ---------- */
  function hydrateFromSession() {
    if (!process.client) return
    try {
      const t = sessionStorage.getItem(STORAGE_TOKEN_KEY)
      token.value = t ?? null

      const e = sessionStorage.getItem(STORAGE_EXPIRES_KEY)
      expiresAt.value = e ? Number(e) : null
    } catch {
      token.value = null
      expiresAt.value = null
    }
  }

  /* ---------- NEW: hydrate user from Telegram initData ---------- */
  function hydrateUserFromTelegramStorage(): TelegramUser | null {
    if (!process.client) return null
    try {
      // Adjust the key name if your Telegram wrapper uses a different one
      const tgParamsRaw = sessionStorage.getItem('__telegram__initParams')
      if (!tgParamsRaw) return null

      const parsed = JSON.parse(tgParamsRaw)
      const tgUser = parsed?.user
      if (!tgUser) return null

      const mapped: TelegramUser = {
        id: tgUser.id,
        first_name: tgUser.first_name,
        last_name: tgUser.last_name,
        username: tgUser.username,
        language_code: tgUser.language_code,
        is_premium: tgUser.is_premium,
        photo_url: tgUser.photo_url,
      }

      user.value = mapped
      return mapped
    } catch (err) {
      console.warn('[useAuthStore] Failed to hydrate Telegram user:', err)
      return null
    }
  }

  /* ---------- Token persistence helpers ---------- */
  function setToken(t: string | null, eAt: number | null = null) {
    token.value = t
    expiresAt.value = eAt
    if (!process.client) return
    try {
      if (t) sessionStorage.setItem(STORAGE_TOKEN_KEY, t)
      else sessionStorage.removeItem(STORAGE_TOKEN_KEY)

      if (eAt) sessionStorage.setItem(STORAGE_EXPIRES_KEY, String(eAt))
      else sessionStorage.removeItem(STORAGE_EXPIRES_KEY)
    } catch {}
  }

  function clearToken() {
    setToken(null, null)
  }

  function setUser(u: TelegramUser | null) {
    user.value = u
  }

  function clearAuth() {
    clearToken()
    setUser(null)
  }

  /* ---------- Accessors ---------- */
  const getToken = () => token.value
  const getExpiresAt = () => expiresAt.value
  const isAuthenticated = computed(() => !!token.value)

  /* ---------- Initialization ---------- */
  if (process.client) {
    hydrateFromSession()
    if (!user.value) {
      hydrateUserFromTelegramStorage()
    }
  }

  return {
    token,
    expiresAt,
    user,
    hydrateFromSession,
    hydrateUserFromTelegramStorage,
    setToken,
    clearToken,
    getToken,
    getExpiresAt,
    setUser,
    clearAuth,
    isAuthenticated,
  }
})
