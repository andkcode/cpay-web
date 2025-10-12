// stores/useAuthStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ComputedRef } from 'vue'

const SESSION_KEY = 'cpay_auth_token'

/**
 * Простая promise-based mutex для предотвращения гонок при записи/чтении токена.
 */
class SimpleMutex {
  private _locking: Promise<void> = Promise.resolve()
  lock<T>(fn: () => Promise<T> | T): Promise<T> {
    const p = this._locking.then(() => Promise.resolve(fn()))
    // ensure next operation waits for current
    this._locking = p.then(() => undefined, () => undefined)
    return p
  }
}

const mutex = new SimpleMutex()

export const useAuthStore = defineStore('auth', () => {
  // token хранится в памяти (reactive ref)
  const token = ref<string | null>(null)
  // флаг загрузки восстановления из sessionStorage
  const hydrated = ref(false)

  // isAuthenticated computed
  const isAuthenticated: ComputedRef<boolean> = computed(
    () => !!token.value && token.value.length > 0
  )

  // Get token synchronously
  function getToken(): string | null {
    return token.value
  }

  // Internal helper: persist to sessionStorage (client-only)
  function persistToSession(tokenValue: string | null) {
    if (typeof window === 'undefined') return
    try {
      if (tokenValue === null) {
        sessionStorage.removeItem(SESSION_KEY)
      } else {
        sessionStorage.setItem(SESSION_KEY, tokenValue)
      }
    } catch (e) {
      // sessionStorage может выбросить в некоторых режимах — silently ignore
      // но не ломаем основной поток
      // eslint-disable-next-line no-console
      console.warn('sessionStorage persistence error (auth):', e)
    }
  }

  // Set token in a race-safe way
  async function setToken(newToken: string) {
    return mutex.lock(async () => {
      token.value = newToken
      // persist to sessionStorage (client only)
      persistToSession(newToken)
      return token.value
    })
  }

  // Clear token safely
  async function clearToken() {
    return mutex.lock(async () => {
      token.value = null
      persistToSession(null)
      return true
    })
  }

  // Restore token from sessionStorage (call on client startup / reload)
  async function hydrateFromSession() {
    if (hydrated.value) return // idempotent
    hydrated.value = true
    if (typeof window === 'undefined') return
    try {
      const stored = sessionStorage.getItem(SESSION_KEY)
      if (stored) {
        // setToken uses mutex
        await mutex.lock(() => {
          token.value = stored
          return Promise.resolve()
        })
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('Auth hydrate error:', e)
    }
  }

  // Expose a safe reactive token ref if needed
  const tokenRef = token

  return {
    tokenRef,
    getToken,
    setToken,
    clearToken,
    isAuthenticated: isAuthenticated as ComputedRef<boolean>,
    hydrateFromSession,
  }
})
