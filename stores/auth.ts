// stores/useAuth.ts
import { defineStore } from 'pinia'
import { ref, computed, watch, onUnmounted } from 'vue'

/** Types */
export interface TelegramUser {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  language_code?: string
  is_premium?: boolean
}

interface IssueResponse {
  bearer: string
  expiresAt?: number // epoch ms, optional
}

const SESSION_TOKEN_KEY = 'tg_jwt'
const SESSION_USER_KEY = 'tg_user'

/**
 * Auth store:
 * - token stored in memory (ref)
 * - token duplicated to sessionStorage
 * - no cookies used
 * - provides simple events for reauth
 */
export const useAuthStore = defineStore('auth', () => {
  // in-memory reactive state
  const token = ref<string | null>(null)
  const expiresAt = ref<number | null>(null)
  const user = ref<TelegramUser | null>(null)

  // reactive derived state
  const isAuthenticated = computed(() => {
    if (!token.value) return false
    if (!expiresAt.value) return true
    return Date.now() < expiresAt.value
  })

  // helper: persist -> sessionStorage (client only)
  function persistToSession() {
    if (typeof window === 'undefined') return
    if (token.value) {
      sessionStorage.setItem(SESSION_TOKEN_KEY, token.value)
      if (expiresAt.value) {
        sessionStorage.setItem(`${SESSION_TOKEN_KEY}:exp`, String(expiresAt.value))
      } else {
        sessionStorage.removeItem(`${SESSION_TOKEN_KEY}:exp`)
      }
    } else {
      sessionStorage.removeItem(SESSION_TOKEN_KEY)
      sessionStorage.removeItem(`${SESSION_TOKEN_KEY}:exp`)
    }

    if (user.value) {
      sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user.value))
    } else {
      sessionStorage.removeItem(SESSION_USER_KEY)
    }
  }

  // helper: restore from sessionStorage (client-only)
  function restoreFromSession() {
    if (typeof window === 'undefined') return
    const sTok = sessionStorage.getItem(SESSION_TOKEN_KEY)
    if (sTok) {
      token.value = sTok
      const sExp = sessionStorage.getItem(`${SESSION_TOKEN_KEY}:exp`)
      if (sExp) expiresAt.value = Number(sExp)
    }
    const sUser = sessionStorage.getItem(SESSION_USER_KEY)
    if (sUser) {
      try {
        user.value = JSON.parse(sUser)
      } catch {
        user.value = null
      }
    }
  }

  // set / clear token API
  function setToken(newToken: string, expMs?: number | null) {
    token.value = newToken
    expiresAt.value = expMs ?? null
    persistToSession()
  }

  function clearToken() {
    token.value = null
    expiresAt.value = null
    user.value = null
    persistToSession()
    // notify app that auth is required
    emitAuthRequired()
  }

  function setUser(u: TelegramUser | null) {
    user.value = u
    persistToSession()
  }

  // small event system -> app can listen for 'tg:auth-required'
  function emitAuthRequired() {
    if (typeof window === 'undefined') return
    window.dispatchEvent(new CustomEvent('tg:auth-required'))
  }

  // optionally call restore immediately when store created (client only)
  if (typeof window !== 'undefined') {
    restoreFromSession()
  }

  // auto-clear expired token periodically (lightweight)
  // Use watch to react to token and expiresAt; do not create heavy timers
  let expiryTimerId: number | null = null
  function scheduleExpiryCheck() {
    if (expiryTimerId !== null) {
      clearTimeout(expiryTimerId)
      expiryTimerId = null
    }
    if (!expiresAt.value) return
    const msLeft = expiresAt.value - Date.now()
    if (msLeft <= 0) {
      // expired now
      clearToken()
      return
    }
    // setTimeout uses number; guard it
    expiryTimerId = window.setTimeout(() => {
      clearToken()
    }, Math.min(msLeft, 1000 * 60 * 60 * 24)) // cap to a day to avoid huge timers
  }

  // react to expiresAt changes
  const stopWatch = watch([token, expiresAt], () => {
    scheduleExpiryCheck()
  }, { immediate: true })

  onUnmounted(() => {
    stopWatch()
    if (expiryTimerId !== null) {
      clearTimeout(expiryTimerId)
      expiryTimerId = null
    }
  })

  return {
    token,
    expiresAt,
    user,
    isAuthenticated,
    setToken,
    clearToken,
    setUser,
    restoreFromSession,
    emitAuthRequired,
  }
})
