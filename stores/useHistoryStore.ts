import { defineStore } from 'pinia'
import { ref, computed, watch, type Ref } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useHistoryApi, type TransactionUI } from '@/composables/useHistoryApi'

const CACHE_TTL = 1000 * 60 * 5 // 5 minutes
const STORAGE_KEY = 'history_cache'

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
  transactions: TransactionUI[]
  lastFetched: number
}

export const useHistoryStore = defineStore('history', () => {
  /* ======================================================
   * ====== DEPENDENCIES =================================
   * ====================================================== */
  const auth = useAuthStore()
  const api = useHistoryApi()

  /* ======================================================
   * ====== STATE =========================================
   * ====================================================== */
  const deposits = ref<DepositItem[]>([])
  const withdrawals = ref<DepositItem[]>([])
  const transactions = ref<TransactionUI[]>([])
  const isLoading = ref(false)
  const historyError = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  /* ======================================================
   * ====== CACHE LOAD (localStorage) =====================
   * ====================================================== */
  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(STORAGE_KEY)
    if (cached) {
      try {
        const parsed: CachedHistory = JSON.parse(cached)
        if (Date.now() - parsed.lastFetched < CACHE_TTL) {
          deposits.value = parsed.deposits
          withdrawals.value = parsed.withdrawals
          transactions.value = parsed.transactions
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

  /* ======================================================
   * ====== WATCHERS ======================================
   * ====================================================== */
  watch(
    [deposits, withdrawals, transactions, lastFetched],
    ([d, w, tx, time]) => {
      if (!time || typeof window === 'undefined') return
      const cacheData: CachedHistory = {
        deposits: d,
        withdrawals: w,
        transactions: tx,
        lastFetched: time,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cacheData))
    },
    { deep: true }
  )

  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) clearHistory()
    }
  )

  /* ======================================================
   * ====== COMPUTED ======================================
   * ====================================================== */
  const hasHistory = computed(() => deposits.value.length > 0 || withdrawals.value.length > 0)
  const hasTransactions = computed(() => transactions.value.length > 0)
  const hasError = computed(() => !!historyError.value)
  const isCacheValid = computed(
    () => lastFetched.value && Date.now() - lastFetched.value < CACHE_TTL
  )

  /* ======================================================
   * ====== HELPERS =======================================
   * ====================================================== */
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

  /* ======================================================
   * ====== ACTIONS =======================================
   * ====================================================== */

  /** Fetch user deposits */
  async function fetchUserDeposits(options?: { status?: string; token?: string; force?: boolean }) {
    const { status, token, force = false } = options ?? {}
    if (!force && isCacheValid.value && deposits.value.length > 0) return deposits.value
    return handleFetch(isLoading, () => api.getUserDeposits(status, token), (data) => (deposits.value = data))
  }

  /** Fetch user withdrawals */
  async function fetchUserWithdrawals(options?: { status?: string; token?: string; force?: boolean }) {
    const { status, token, force = false } = options ?? {}
    if (!force && isCacheValid.value && withdrawals.value.length > 0) return withdrawals.value
    return handleFetch(isLoading, () => api.getUserWithdrawals(status, token), (data) => (withdrawals.value = data))
  }

  /** Fetch single deposit by ID */
  async function fetchDepositById(id: number) {
    return handleFetch(ref(false), () => api.getDepositById(id))
  }

  /** Fetch single withdrawal by ID */
  async function fetchWithdrawalById(id: number) {
    return handleFetch(ref(false), () => api.getWithdrawalById(id))
  }

  /** Fetch transactions for a specific token */
  async function fetchTokenTransactions(tokenId: number, options?: { force?: boolean }) {
    const data = await handleFetch(isLoading, () => api.fetchTokenTransactions(tokenId, options))
    transactions.value = data
    return data
  }

  /** Force refresh all history */
  async function refreshHistory() {
    await Promise.all([
      fetchUserDeposits({ force: true }),
      fetchUserWithdrawals({ force: true }),
    ])
  }

  /** Clear all cached history */
  function clearHistory() {
    deposits.value = []
    withdrawals.value = []
    transactions.value = []
    historyError.value = null
    lastFetched.value = null
    isLoading.value = false
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  /** Invalidate cache without clearing data */
  function invalidateCache() {
    lastFetched.value = null
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  /* ======================================================
   * ====== EXPORT ========================================
   * ====================================================== */
  return {
    // state
    deposits,
    withdrawals,
    transactions,
    isLoading,
    historyError,
    lastFetched,

    // computed
    hasHistory,
    hasTransactions,
    hasError,
    isCacheValid,

    // actions
    fetchUserDeposits,
    fetchUserWithdrawals,
    fetchDepositById,
    fetchWithdrawalById,
    fetchTokenTransactions,
    refreshHistory,
    clearHistory,
    invalidateCache,

    // helpers passthrough from API (optional UI usage)
    formatDate: api.formatDate,
    formatAmount: api.formatAmount,
    getTransactionLabel: api.getTransactionLabel,
    getTransactionIcon: api.getTransactionIcon,
    getTransactionSign: api.getTransactionSign,
    getTransactionColor: api.getTransactionColor,
    getStatusLabel: api.getStatusLabel,
    getStatusBgClass: api.getStatusBgClass,
    getStatusBadgeClass: api.getStatusBadgeClass,
    groupedTransactions: api.groupedTransactions,
  }
})
