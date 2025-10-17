// stores/useCheckStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type { Ref } from 'vue'
import { useCheckApi, type Check, type CheckPayload } from '@/composables/useCheckApi'
import { useAuthStore } from '@/stores/useAuthStore'

const CACHE_TTL = 1000 * 60 * 5 // 5 minutes

interface CacheEntry {
  data: Check
  timestamp: number
}

interface StatusCacheEntry {
  data: Check[]
  timestamp: number
}

export const useCheckStore = defineStore('check', () => {
  const auth = useAuthStore()
  const api = useCheckApi()

  // ─── State ──────────────────────────────────────────────
  // primary in-memory caches
  const checksById = ref<Map<string, CacheEntry>>(new Map())
  const checksByStatus = ref<Map<string, StatusCacheEntry>>(new Map())

  // user's checks (source of truth for lists)
  const userChecksData = ref<Check[]>([])

  // loading flags
  const isCreating = ref(false)
  const isLoadingUserChecks = ref(false)
  const loadingById = ref<Map<string, boolean>>(new Map())
  const loadingByStatus = ref<Map<string, boolean>>(new Map())
  const activatingMap = ref<Map<string, boolean>>(new Map())
  const cancellingMap = ref<Map<string, boolean>>(new Map())

  // errors
  const createError = ref<string | null>(null)
  const userChecksError = ref<string | null>(null)
  const errorById = ref<Map<string, string>>(new Map())
  const errorByStatus = ref<Map<string, string>>(new Map())
  const activateError = ref<Map<string, string>>(new Map())
  const cancelError = ref<Map<string, string>>(new Map())

  // ─── Computed ───────────────────────────────────────────
  const userChecks = computed(() =>
    [...userChecksData.value].sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime()
      const tb = new Date(b.createdAt || 0).getTime()
      return tb - ta
    })
  )

  const hasUserChecks = computed(() => userChecksData.value.length > 0)
  const activeChecks = computed(() => userChecks.value.filter(c => c.status === 'ACTIVE'))
  const pendingChecks = computed(() => userChecks.value.filter(c => c.status === 'PENDING'))
  const completedChecks = computed(() =>
    userChecks.value.filter(c => c.status === 'COMPLETED' || c.status === 'CANCELLED')
  )

  const hasAnyLoading = computed(() =>
    isCreating.value ||
    isLoadingUserChecks.value ||
    loadingById.value.size > 0 ||
    loadingByStatus.value.size > 0 ||
    activatingMap.value.size > 0 ||
    cancellingMap.value.size > 0
  )

  const hasAnyError = computed(() =>
    !!createError.value ||
    !!userChecksError.value ||
    errorById.value.size > 0 ||
    errorByStatus.value.size > 0 ||
    activateError.value.size > 0 ||
    cancelError.value.size > 0
  )

  // ─── Helpers / Cache utils ──────────────────────────────
  function isEntryValid(ts: number) {
    return Date.now() - ts < CACHE_TTL
  }

  function getCachedCheck(publicId: string): Check | null {
    const e = checksById.value.get(publicId)
    if (!e) return null
    if (!isEntryValid(e.timestamp)) {
      checksById.value.delete(publicId)
      return null
    }
    return e.data
  }

  function setCachedCheck(check: Check) {
    checksById.value.set(check.publicId, { data: check, timestamp: Date.now() })

    // keep userChecksData in sync
    const idx = userChecksData.value.findIndex(c => c.publicId === check.publicId)
    if (idx !== -1) {
      userChecksData.value[idx] = check
    } else {
      userChecksData.value.push(check)
    }
  }

  function removeCachedCheck(publicId: string) {
    checksById.value.delete(publicId)
    const idx = userChecksData.value.findIndex(c => c.publicId === publicId)
    if (idx !== -1) userChecksData.value.splice(idx, 1)
  }

  function getCachedStatusChecks(status: string): Check[] | null {
    const e = checksByStatus.value.get(status)
    if (!e) return null
    if (!isEntryValid(e.timestamp)) {
      checksByStatus.value.delete(status)
      return null
    }
    return e.data
  }

  function setCachedStatusChecks(status: string, checks: Check[]) {
    checksByStatus.value.set(status, { data: checks, timestamp: Date.now() })
    // update per-id cache and userChecksData
    for (const c of checks) {
      setCachedCheck(c)
    }
  }

  function setUserChecksArray(checks: Check[]) {
    userChecksData.value = checks
    // repopulate id-cache with fresh timestamps
    for (const c of checks) {
      checksById.value.set(c.publicId, { data: c, timestamp: Date.now() })
    }
  }

  function invalidateCache() {
    checksById.value.clear()
    checksByStatus.value.clear()
  }

  // ─── Loading / Error helpers ────────────────────────────
  function setLoadingMap(mapRef: Ref<Map<string, boolean>>, key: string, value: boolean) {
    if (value) mapRef.value.set(key, true)
    else mapRef.value.delete(key)
  }

  function setErrorMap(mapRef: Ref<Map<string, string>>, key: string, value: string | null) {
    if (value) mapRef.value.set(key, value)
    else mapRef.value.delete(key)
  }

  function clearAllErrors() {
    createError.value = null
    userChecksError.value = null
    errorById.value.clear()
    errorByStatus.value.clear()
    activateError.value.clear()
    cancelError.value.clear()
  }

  // ─── Actions ────────────────────────────────────────────

  /**
   * Fetch all checks for current user (with in-memory TTL caching)
   */
  async function fetchUserChecks(options?: { force?: boolean }) {
    const force = options?.force ?? false

    if (!api.isAuthenticated.value) {
      const msg = 'Not authenticated'
      userChecksError.value = msg
      throw new Error(msg)
    }

    // If we have userChecks and TTL still valid for all items, return cached list (best-effort)
    if (!force && userChecksData.value.length > 0) {
      // basic TTL check: ensure at least one entry is valid (to avoid returning stale empty list)
      const anyValid = userChecksData.value.some(c => {
        const e = checksById.value.get(c.publicId)
        return e ? isEntryValid(e.timestamp) : false
      })
      if (anyValid) return userChecks.value
    }

    try {
      isLoadingUserChecks.value = true
      userChecksError.value = null

      const checks = await api.getUserChecks()
      setUserChecksArray(checks)
      return userChecks.value
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch user checks'
      userChecksError.value = msg
      console.error('[CheckStore] fetchUserChecks failed:', err)
      throw err
    } finally {
      isLoadingUserChecks.value = false
    }
  }

  /**
   * Fetch check by publicId (uses per-id cache)
   */
  async function fetchCheckById(publicId: string, options?: { force?: boolean }) {
    const force = options?.force ?? false
    if (!publicId) throw new Error('publicId is required')

    const cached = !force ? getCachedCheck(publicId) : null
    if (cached) return cached

    if (!api.isAuthenticated.value) {
      const msg = 'Not authenticated'
      setErrorMap(errorById, publicId, msg)
      throw new Error(msg)
    }

    try {
      setLoadingMap(loadingById, publicId, true)
      setErrorMap(errorById, publicId, null)

      const check = await api.getCheckById(publicId)
      setCachedCheck(check)
      return check
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch check by id'
      setErrorMap(errorById, publicId, msg)
      console.error(`[CheckStore] fetchCheckById(${publicId}) failed:`, err)
      throw err
    } finally {
      setLoadingMap(loadingById, publicId, false)
    }
  }

  /**
   * Fetch checks by status (cached)
   */
  async function fetchChecksByStatus(status: string, options?: { force?: boolean }) {
    const force = options?.force ?? false
    if (!status) throw new Error('status is required')

    const cached = !force ? getCachedStatusChecks(status) : null
    if (cached) return cached

    if (!api.isAuthenticated.value) {
      const msg = 'Not authenticated'
      setErrorMap(errorByStatus, status, msg)
      throw new Error(msg)
    }

    try {
      setLoadingMap(loadingByStatus, status, true)
      setErrorMap(errorByStatus, status, null)

      const checks = await api.getChecksByStatus(status)
      setCachedStatusChecks(status, checks)
      return checks
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch checks by status'
      setErrorMap(errorByStatus, status, msg)
      console.error(`[CheckStore] fetchChecksByStatus(${status}) failed:`, err)
      throw err
    } finally {
      setLoadingMap(loadingByStatus, status, false)
    }
  }

  /**
   * Create a new check
   */
  async function createCheck(payload: CheckPayload) {
    if (!api.isAuthenticated.value) {
      const msg = 'Not authenticated'
      createError.value = msg
      throw new Error(msg)
    }

    try {
      isCreating.value = true
      createError.value = null

      const created = await api.createCheck(payload)
      setCachedCheck(created)
      return created
    } catch (err: any) {
      const msg = err?.message || 'Failed to create check'
      createError.value = msg
      console.error('[CheckStore] createCheck failed:', err)
      throw err
    } finally {
      isCreating.value = false
    }
  }

  /**
   * Activate a check
   */
  async function activateCheck(publicId: string) {
    if (!api.isAuthenticated.value) {
      const msg = 'Not authenticated'
      setErrorMap(activateError, publicId, msg)
      throw new Error(msg)
    }

    try {
      setLoadingMap(activatingMap, publicId, true)
      setErrorMap(activateError, publicId, null)

      const updated = await api.activateCheck(publicId)
      setCachedCheck(updated)
      return updated
    } catch (err: any) {
      const msg = err?.message || 'Failed to activate check'
      setErrorMap(activateError, publicId, msg)
      console.error(`[CheckStore] activateCheck(${publicId}) failed:`, err)
      throw err
    } finally {
      setLoadingMap(activatingMap, publicId, false)
    }
  }

  /**
   * Cancel a check
   */
  async function cancelCheck(publicId: string) {
    if (!api.isAuthenticated.value) {
      const msg = 'Not authenticated'
      setErrorMap(cancelError, publicId, msg)
      throw new Error(msg)
    }

    try {
      setLoadingMap(cancellingMap, publicId, true)
      setErrorMap(cancelError, publicId, null)

      const updated = await api.cancelCheck(publicId)
      setCachedCheck(updated)
      return updated
    } catch (err: any) {
      const msg = err?.message || 'Failed to cancel check'
      setErrorMap(cancelError, publicId, msg)
      console.error(`[CheckStore] cancelCheck(${publicId}) failed:`, err)
      throw err
    } finally {
      setLoadingMap(cancellingMap, publicId, false)
    }
  }

  /**
   * Force refresh all caches for user's checks
   */
  async function refreshUserChecks() {
    await fetchUserChecks({ force: true })
  }

  // ─── Cleanup / lifecycle ────────────────────────────────
  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) {
        // Clear all in-memory state on logout
        checksById.value.clear()
        checksByStatus.value.clear()
        userChecksData.value = []
        isCreating.value = false
        isLoadingUserChecks.value = false
        loadingById.value.clear()
        loadingByStatus.value.clear()
        activatingMap.value.clear()
        cancellingMap.value.clear()
        clearAllErrors()
      }
    }
  )

  // ─── Return public API ──────────────────────────────────
  return {
    // state
    userChecksData,
    checksById,
    checksByStatus,

    // loading
    isCreating,
    isLoadingUserChecks,
    loadingById,
    loadingByStatus,
    activatingMap,
    cancellingMap,

    // errors
    createError,
    userChecksError,
    errorById,
    errorByStatus,
    activateError,
    cancelError,

    // computed
    userChecks,
    hasUserChecks,
    activeChecks,
    pendingChecks,
    completedChecks,
    hasAnyLoading,
    hasAnyError,

    // cache & helpers
    getCachedCheck,
    getCachedStatusChecks: (status: string) => getCachedStatusChecks(status),
    setCachedCheck,
    removeCachedCheck,
    setCachedStatusChecks,
    setUserChecks: setUserChecksArray,
    invalidateCache,

    // actions
    fetchUserChecks,
    fetchCheckById,
    fetchChecksByStatus,
    createCheck,
    activateCheck,
    cancelCheck,
    refreshUserChecks,

    // errors
    clearAllErrors,
  }
})
