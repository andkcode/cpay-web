// stores/useHistoryStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type { Ref, ComputedRef } from 'vue'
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
  const auth = useAuthStore()
  const api = useHistoryApi()

  // ─── State ──────────────────────────────────────────────
  const deposits = ref<DepositItem[]>([])
  const withdrawals = ref<DepositItem[]>([])
  const isLoadingDeposits = ref(false)
  const isLoadingWithdrawals = ref(false)
  const historyError = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  // ─── Load from localStorage ─────────────────────────────
  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(STORAGE_KEY)
    if (cached) {
      try {
        const parsed: CachedHistory = JSON.parse(cached)
        if (Date.now() - parsed.lastFetched < CACHE_TTL) {
          deposits.value = parsed.deposits
          withdrawals.value = parsed.withdrawals
          lastFetched.value = parsed.lastFetched
        }
      } catch (err) {
        console.warn('[HistoryStore] Failed to parse cache:', err)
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
  const isCacheValid = computed(() =>
    lastFetched.value ? Date.now() - lastFetched.value < CACHE_TTL : false
  )
  const isLoading = computed(() => isLoadingDeposits.value || isLoadingWithdrawals.value)

  // ─── Actions ─────────────────────────────────────────────
  async function fetchUserDeposits(options?: { status?: string; token?: string; force?: boolean }): Promise<DepositItem[]> {
    const { status, token, force = false } = options ?? {}
    if (!auth.isAuthenticated) throw new Error('Not authenticated')

    if (!force && isCacheValid.value && deposits.value.length > 0) {
      return deposits.value
    }

    try {
      isLoadingDeposits.value = true
      historyError.value = null
      const data = await api.getUserDeposits(status, token)
      deposits.value = data
      lastFetched.value = Date.now()
      return data
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch deposit history'
      historyError.value = msg
      console.error('[HistoryStore] fetchUserDeposits failed:', err)
      throw err
    } finally {
      isLoadingDeposits.value = false
    }
  }

  async function fetchUserWithdrawals(options?: { status?: string; token?: string; force?: boolean }): Promise<DepositItem[]> {
    const { status, token, force = false } = options ?? {}
    if (!auth.isAuthenticated) throw new Error('Not authenticated')

    if (!force && isCacheValid.value && withdrawals.value.length > 0) {
      return withdrawals.value
    }

    try {
      isLoadingWithdrawals.value = true
      historyError.value = null
      const data = await api.getUserWithdrawals(status, token)
      withdrawals.value = data
      lastFetched.value = Date.now()
      return data
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch withdrawal history'
      historyError.value = msg
      console.error('[HistoryStore] fetchUserWithdrawals failed:', err)
      throw err
    } finally {
      isLoadingWithdrawals.value = false
    }
  }

  async function fetchDepositById(id: number): Promise<DepositItem | null> {
    if (!auth.isAuthenticated) throw new Error('Not authenticated')
    try {
      return await api.getDepositById(id)
    } catch (err: any) {
      console.error('[HistoryStore] fetchDepositById failed:', err)
      historyError.value = err?.message || 'Failed to fetch deposit details'
      return null
    }
  }

  async function fetchWithdrawalById(id: number): Promise<DepositItem | null> {
    if (!auth.isAuthenticated) throw new Error('Not authenticated')
    try {
      return await api.getWithdrawalById(id)
    } catch (err: any) {
      console.error('[HistoryStore] fetchWithdrawalById failed:', err)
      historyError.value = err?.message || 'Failed to fetch withdrawal details'
      return null
    }
  }

  async function refreshHistory(): Promise<void> {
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
