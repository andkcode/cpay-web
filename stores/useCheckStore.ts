// stores/useCheckStore.ts
import { defineStore } from 'pinia'
import { watch } from 'vue'
import { useCheckApi } from '@/composables/useCheckApi'
import { useAuthStore } from '@/stores/useAuthStore'
import type { Check, CheckPayload } from '@/composables/useCheckApi'

const CACHE_TTL = 1000 * 60 * 5 // 5 minutes (оставлено прежним)

/**
 * Cache entry interfaces (сохранены имена)
 */
interface CacheEntry {
  data: Check
  timestamp: number
}

interface StatusCacheEntry {
  data: Check[]
  timestamp: number
}

/**
 * Centralized error normalization for store-level handling
 */
function normalizeStoreError(err: unknown, fallback = 'Store operation failed'): string {
  if (!err) return fallback
  if (err instanceof Error) return err.message || fallback
  try {
    const anyErr = err as Record<string, unknown>
    if (typeof anyErr?.message === 'string') return anyErr.message
  } catch {
    return fallback
  }
  return fallback
}

/**
 * Обновлённый Pinia store: options-style для ясной структуры state/getters/actions.
 * Имена возвращаемых переменных / функций сохранены.
 */
export const useCheckStore = defineStore('check', {

  state: () => ({
    // primary in-memory caches (используем shallowRef-подход через инициализацию в state)
    checksById: new Map<string, CacheEntry>() as Map<string, CacheEntry>,
    checksByStatus: new Map<string, StatusCacheEntry>() as Map<string, StatusCacheEntry>,

    // user's checks (source of truth for lists)
    userChecksData: [] as Check[],

    // loading flags
    isCreating: false,
    isLoadingChecks: false,
    loadingById: new Map<string, boolean>() as Map<string, boolean>,
    loadingByStatus: new Map<string, boolean>() as Map<string, boolean>,
    activatingMap: new Map<string, boolean>() as Map<string, boolean>,
    cancellingMap: new Map<string, boolean>() as Map<string, boolean>,

    // errors
    createError: null as string | null,
    checksError: null as string | null,
    errorById: new Map<string, string>() as Map<string, string>,
    errorByStatus: new Map<string, string>() as Map<string, string>,
    activateError: new Map<string, string>() as Map<string, string>,
    cancelError: new Map<string, string>() as Map<string, string>,
  }),

  getters: {
    // Sorted user checks (most recent first)
    userChecks(state): Check[] {
      // Defensive copy + sort to avoid mutating state directly
      return [...state.userChecksData].sort((a, b) => {
        const ta = new Date(a.createdAt || 0).getTime()
        const tb = new Date(b.createdAt || 0).getTime()
        return tb - ta
      })
    },

    hasUserChecks(state): boolean {
      return state.userChecksData.length > 0
    },

    activeChecks(state): Check[] {
      return this.userChecks.filter((c) => c.statusCheck === 'ACTIVE')
    },

    pendingChecks(state): Check[] {
      return this.userChecks.filter((c) => c.statusCheck === 'PENDING')
    },

    completedChecks(state): Check[] {
      return this.userChecks.filter((c) => c.statusCheck === 'COMPLETED' || c.statusCheck === 'CANCELLED')
    },

    hasAnyLoading(state): boolean {
      // A single boolean check on maps sizes is cheap and avoids creating reactive arrays
      return (
        state.isCreating ||
        state.isLoadingChecks ||
        state.loadingById.size > 0 ||
        state.loadingByStatus.size > 0 ||
        state.activatingMap.size > 0 ||
        state.cancellingMap.size > 0
      )
    },

    hasAnyError(state): boolean {
      return (
        !!state.createError ||
        !!state.checksError ||
        state.errorById.size > 0 ||
        state.errorByStatus.size > 0 ||
        state.activateError.size > 0 ||
        state.cancelError.size > 0
      )
    },
  },

  actions: {
    // ─── Helpers / Cache utils ──────────────────────────────
    isEntryValid(ts: number) {
      return Date.now() - ts < CACHE_TTL
    },

    getCachedCheck(publicId: string): Check | null {
      this.cleanupExpiredCache()
      const e = this.checksById.get(publicId)
      if (!e) return null
      if (!this.isEntryValid(e.timestamp)) {
        this.checksById.delete(publicId)
        return null
      }
      return e.data
    },

    setCachedCheck(check: Check) {
      this.checksById.set(check.publicId, { data: check, timestamp: Date.now() })

      // keep userChecksData in sync (replace or push)
      const idx = this.userChecksData.findIndex((c) => c.publicId === check.publicId)
      if (idx !== -1) {
        // replace in-place for reactivity
        this.userChecksData.splice(idx, 1, check)
      } else {
        this.userChecksData.push(check)
      }
    },

    removeCachedCheck(publicId: string) {
      this.checksById.delete(publicId)
      const idx = this.userChecksData.findIndex((c) => c.publicId === publicId)
      if (idx !== -1) this.userChecksData.splice(idx, 1)
    },

    getCachedStatusChecks(status: string): Check[] | null {
      this.cleanupExpiredCache()
      const e = this.checksByStatus.get(status)
      if (!e) return null
      if (!this.isEntryValid(e.timestamp)) {
        this.checksByStatus.delete(status)
        return null
      }
      return e.data
    },

    setCachedStatusChecks(status: string, checks: Check[]) {
      this.checksByStatus.set(status, { data: checks, timestamp: Date.now() })
      // update per-id cache and userChecksData
      for (const c of checks) {
        this.setCachedCheck(c)
      }
    },

    setUserChecks(checks: Check[]) {
      // replace entire array with fresh data (keeps timestamps updated)
      this.userChecksData = checks.slice()
      for (const c of checks) {
        this.checksById.set(c.publicId, { data: c, timestamp: Date.now() })
      }
    },

    invalidateCache() {
      this.checksById.clear()
      this.checksByStatus.clear()
    },

    cleanupExpiredCache() {
    const now = Date.now()

    for (const [key, entry] of this.checksById.entries()) {
      if (now - entry.timestamp >= CACHE_TTL) {
        this.checksById.delete(key)
      }
    }

    for (const [key, entry] of this.checksByStatus.entries()) {
      if (now - entry.timestamp >= CACHE_TTL) {
        this.checksByStatus.delete(key)
      }
    }
    },

    // ─── Loading / Error helpers ────────────────────────────
    setLoadingMap(map: Map<string, boolean>, key: string, value: boolean) {
      if (value) map.set(key, true)
      else map.delete(key)
    },

    setErrorMap(map: Map<string, string>, key: string, value: string | null) {
      if (value) map.set(key, value)
      else map.delete(key)
    },

    clearAllErrors() {
      this.createError = null
      this.checksError = null
      this.errorById.clear()
      this.errorByStatus.clear()
      this.activateError.clear()
      this.cancelError.clear()
    },

    // ─── Actions (networking + state) ───────────────────────
    /**
     * Fetch all checks for current user (with in-memory TTL caching)
     */
    async fetchUserChecks(options?: { force?: boolean }) {
      const api = useCheckApi()
      const force = options?.force ?? false

      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.checksError = msg
        throw new Error(msg)
      }

      // Best-effort TTL: if any entry is valid, return cached list
      if (!force && this.userChecksData.length > 0) {
        const anyValid = this.userChecksData.some(c => {
          const e = this.checksById.get(c.publicId)
          return e ? this.isEntryValid(e.timestamp) : false
        })
        if (anyValid) return this.userChecks
      }

      try {
        this.isLoadingChecks = true
        this.checksError = null
        const checks = await api.getUserChecks()
        this.setUserChecks(checks)
        return this.userChecks
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to fetch user checks')
        this.checksError = msg
        // keep console logging for debugging
        console.error('[CheckStore] fetchUserChecks failed:', err)
        throw new Error(msg)
      } finally {
        this.isLoadingChecks = false
      }
    },

    /**
     * Fetch check by publicId (uses per-id cache)
     */
    async fetchCheckById(publicId: string, options?: { force?: boolean }) {
      const api = useCheckApi()
      const force = options?.force ?? false
      if (!publicId) throw new Error('publicId is required')

      const cached = !force ? this.getCachedCheck(publicId) : null
      if (cached) return cached

      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.setErrorMap(this.errorById, publicId, msg)
        throw new Error(msg)
      }

      try {
        this.setLoadingMap(this.loadingById, publicId, true)
        this.setErrorMap(this.errorById, publicId, null)

        const check = await api.getCheckById(publicId)
        this.setCachedCheck(check)
        return check
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to fetch check by id')
        this.setErrorMap(this.errorById, publicId, msg)
        console.error(`[CheckStore] fetchCheckById(${publicId}) failed:`, err)
        throw new Error(msg)
      } finally {
        this.setLoadingMap(this.loadingById, publicId, false)
      }
    },

    /**
     * Fetch checks by status (cached)
     */
    async fetchChecksByStatus(status: string, options?: { force?: boolean }) {
      const api = useCheckApi()
      const force = options?.force ?? false
      if (!status) throw new Error('status is required')

      const cached = !force ? this.getCachedStatusChecks(status) : null
      if (cached) return cached

      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.setErrorMap(this.errorByStatus, status, msg)
        throw new Error(msg)
      }

      try {
        this.setLoadingMap(this.loadingByStatus, status, true)
        this.setErrorMap(this.errorByStatus, status, null)

        const checks = await api.getChecksByStatus(status)
        this.setCachedStatusChecks(status, checks)
        return checks
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to fetch checks by status')
        this.setErrorMap(this.errorByStatus, status, msg)
        console.error(`[CheckStore] fetchChecksByStatus(${status}) failed:`, err)
        throw new Error(msg)
      } finally {
        this.setLoadingMap(this.loadingByStatus, status, false)
      }
    },

    /**
     * Create a new check
     */
    async createCheck(payload: CheckPayload) {
      const api = useCheckApi()

      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.createError = msg
        throw new Error(msg)
      }

      try {
        this.isCreating = true
        this.createError = null
        const created = await api.createCheck(payload)
        this.setCachedCheck(created)
        return created
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to create check')
        this.createError = msg
        console.error('[CheckStore] createCheck failed:', err)
        throw new Error(msg)
      } finally {
        this.isCreating = false
      }
    },

    /**
     * Activate a check
     */
    async activateCheck(publicId: string) {
      const api = useCheckApi()
      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.setErrorMap(this.activateError, publicId, msg)
        throw new Error(msg)
      }

      try {
        this.setLoadingMap(this.activatingMap, publicId, true)
        this.setErrorMap(this.activateError, publicId, null)

        const updated = await api.activateCheck(publicId)
        this.setCachedCheck(updated)
        return updated
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to activate check')
        this.setErrorMap(this.activateError, publicId, msg)
        console.error(`[CheckStore] activateCheck(${publicId}) failed:`, err)
        throw new Error(msg)
      } finally {
        this.setLoadingMap(this.activatingMap, publicId, false)
      }
    },

    /**
     * Cancel a check
     */
    async cancelCheck(publicId: string) {
      const api = useCheckApi()
      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.setErrorMap(this.cancelError, publicId, msg)
        throw new Error(msg)
      }

      try {
        this.setLoadingMap(this.cancellingMap, publicId, true)
        this.setErrorMap(this.cancelError, publicId, null)

        const updated = await api.cancelCheck(publicId)
        this.setCachedCheck(updated)
        return updated
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to cancel check')
        this.setErrorMap(this.cancelError, publicId, msg)
        console.error(`[CheckStore] cancelCheck(${publicId}) failed:`, err)
        throw new Error(msg)
      } finally {
        this.setLoadingMap(this.cancellingMap, publicId, false)
      }
    },

    /**
     * Force refresh all caches for user's checks
     */
    async refreshUserChecks() {
      return this.fetchUserChecks({ force: true })
    },

    // ─── Cleanup / lifecycle ────────────────────────────────
    _bindAuthWatcher() {
      // internal helper — called lazily in plugin or on first use
      const auth = useAuthStore()
      // keep store clean on logout
      watch(
        () => auth.isAuthenticated,
        (loggedIn) => {
          if (!loggedIn) {
            this.checksById.clear()
            this.checksByStatus.clear()
            this.userChecksData = []
            this.isCreating = false
            this.isLoadingChecks = false
            this.loadingById.clear()
            this.loadingByStatus.clear()
            this.activatingMap.clear()
            this.cancellingMap.clear()
            this.clearAllErrors()
          }
        },
      )
    },
  },
})
