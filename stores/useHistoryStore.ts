// stores/useHistoryStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type { Ref } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useHistoryApi } from '@/composables/useHistoryApi'

const CACHE_TTL = 1000 * 60 * 5 // 5 minutes
const STORAGE_KEY = 'history'

export interface DepositItem {
  id: number
  chain: string
  token: string
  amount: string
  status: string
  createdAt: string
  updatedAt?: string
}

interface CachedHistory {
  deposits: DepositItem[]
  withdrawals: DepositItem[]
  lastFetched: number
}

export const useHistoryStore = defineStore('history', () => {
  // ─── Dependencies ───────────────────────────────────────
  const auth = useAuthStore()
  const api = useHistoryApi()

  // ─── State ──────────────────────────────────────────────
  const deposits = ref<DepositItem[]>([])
  const withdrawals = ref<DepositItem[]>([])
  const isLoadingDeposits = ref(false)
  const isLoadingWithdrawals = ref(false)
  const historyError = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  // ─── Load Cache from localStorage ───────────────────────
  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(STORAGE_KEY)
    if (cached) {
      try {
        const parsed: CachedHistory = JSON.parse(cached)
        if (Date.now() - parsed.lastFetched < CACHE_TTL) {
          deposits.value = parsed.deposits
          withdrawals.value = parsed.withdrawals
          lastFetched.value = parsed.lastFetched
        } else {
          localStorage.removeItem(STORAGE_KEY)
        }
      } catch (err) {
        console.warn('[HistoryStore] Invalid cache data:', err)
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }

  // ─── Watchers ───────────────────────────────────────────
  watch(
    [deposits, withdrawals, lastFetched],
    ([d, w, time]) => {
      if (!time || typeof window === 'undefined') return
      const data: CachedHistory = { deposits: d, withdrawals: w, lastFetched: time }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    },
    { deep: true }
  )

  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) clearHistory()
    }
  )

  // ─── Computed ───────────────────────────────────────────
  const hasHistory = computed(() => deposits.value.length > 0 || withdrawals.value.length > 0)
  const hasHistoryError = computed(() => !!historyError.value)
  const isCacheValid = computed(
    () => lastFetched.value && Date.now() - lastFetched.value < CACHE_TTL
  )
  const isLoading = computed(() => isLoadingDeposits.value || isLoadingWithdrawals.value)

  // ─── Helpers ────────────────────────────────────────────
  function assertAuth() {
    if (!auth.isAuthenticated) throw new Error('Not authenticated')
  }

  async function handleFetch<T>(
    loader: Ref<boolean>,
    fetchFn: () => Promise<T>,
    assignFn?: (data: T) => void
  ): Promise<T> {
    assertAuth()
    loader.value = true
    historyError.value = null

    try {
      const data = await fetchFn()
      assignFn?.(data)
      lastFetched.value = Date.now()
      return data
    } catch (err: any) {
      console.error('[HistoryStore] Fetch failed:', err)
      historyError.value = err?.message || 'Failed to fetch history'
      throw err
    } finally {
      loader.value = false
    }
  }

  // ─── Actions ─────────────────────────────────────────────
  async function fetchUserDeposits(options?: { status?: string; token?: string; force?: boolean }) {
    const { status, token, force = false } = options ?? {}

    if (!force && isCacheValid.value && deposits.value.length > 0) {
      return deposits.value
    }

    return handleFetch(
      isLoadingDeposits,
      () => api.getUserDeposits(status, token),
      (data) => (deposits.value = data)
    )
  }

  async function fetchUserWithdrawals(options?: { status?: string; token?: string; force?: boolean }) {
    const { status, token, force = false } = options ?? {}

    if (!force && isCacheValid.value && withdrawals.value.length > 0) {
      return withdrawals.value
    }

    return handleFetch(
      isLoadingWithdrawals,
      () => api.getUserWithdrawals(status, token),
      (data) => (withdrawals.value = data)
    )
  }

  async function fetchDepositById(id: number) {
    return handleFetch(ref(false), () => api.getDepositById(id))
  }

  async function fetchWithdrawalById(id: number) {
    return handleFetch(ref(false), () => api.getWithdrawalById(id))
  }

  async function refreshHistory() {
    await Promise.all([
      fetchUserDeposits({ force: true }),
      fetchUserWithdrawals({ force: true }),
    ])
  }

  // ─── Cache Control ───────────────────────────────────────
  function clearHistory() {
    deposits.value = []
    withdrawals.value = []
    historyError.value = null
    lastFetched.value = null
    isLoadingDeposits.value = false
    isLoadingWithdrawals.value = false
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  function invalidateCache() {
    lastFetched.value = null
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  // ─── Return ──────────────────────────────────────────────
  return {
    // state
    deposits,
    withdrawals,
    isLoadingDeposits,
    isLoadingWithdrawals,
    historyError,
    lastFetched,

    // computed
    hasHistory,
    hasHistoryError,
    isCacheValid,
    isLoading,

    // actions
    fetchUserDeposits,
    fetchUserWithdrawals,
    fetchDepositById,
    fetchWithdrawalById,
    refreshHistory,
    clearHistory,
    invalidateCache,
  }
})
