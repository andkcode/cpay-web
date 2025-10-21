import { defineStore } from 'pinia'
import { ref, computed, watch, type Ref } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useHistoryApi, type TransactionUI } from '@/composables/useHistoryApi'

const CACHE_TTL = 1000 * 60 * 60 * 24
const STORAGE_KEY = 'transactions'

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
  withdrawals: Withdrawal[]
  checks: Check[]
  invoices: Invoice[]
  transactions: TransactionUI[]
  lastFetched: number
}

export const useHistoryStore = defineStore('history', () => {
  const auth = useAuthStore()
  const api = useHistoryApi()

  const deposits = ref<DepositItem[]>([])
  const withdrawals = ref<Withdrawal[]>([])
  const checks = ref<Check[]>([])
  const invoices = ref<Invoice[]>([])
  const transactions = ref<TransactionUI[]>([])
  const isLoading = ref(false)
  const historyError = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  // Load cache from localStorage
  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(STORAGE_KEY)
    if (cached) {
      try {
        const parsed: CachedHistory = JSON.parse(cached)
        if (Date.now() - parsed.lastFetched < CACHE_TTL) {
          deposits.value = parsed.deposits
          withdrawals.value = parsed.withdrawals
          checks.value = parsed.checks ?? []
          invoices.value = parsed.invoices ?? []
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

  // Watch for changes to cache
  watch(
    [deposits, withdrawals, checks, invoices, transactions, lastFetched],
    ([d, w, c, i, tx, time]) => {
      if (!time || typeof window === 'undefined') return
      const cacheData: CachedHistory = {
        deposits: d,
        withdrawals: w,
        checks: c,
        invoices: i,
        transactions: tx,
        lastFetched: time,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cacheData))
    },
    { deep: true }
  )

  // Invalidate history on logout
  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) clearHistory()
    }
  )

  // =========================
  // COMPUTED
  // =========================
  const hasHistory = computed(() =>
    deposits.value.length > 0 ||
    withdrawals.value.length > 0 ||
    checks.value.length > 0 ||
    invoices.value.length > 0
  )
  
  const hasTransactions = computed(() => transactions.value.length > 0)
  const hasError = computed(() => !!historyError.value)

  // ✅ Only one declaration of isCacheValid
  const isCacheValid = computed(() => lastFetched.value !== null && Date.now() - lastFetched.value < CACHE_TTL)

  // =========================
  // HELPERS
  // =========================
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

  // =========================
  // ACTIONS
  // =========================
  async function fetchUserDeposits(options?: { status?: string; token?: string; force?: boolean }) {
    const { status, token, force = false } = options ?? {}
    if (!force && isCacheValid.value && deposits.value.length > 0) return deposits.value
    return handleFetch(isLoading, () => api.getUserDeposits(status, token), (data) => (deposits.value = data))
  }

  async function fetchUserWithdrawals(options?: { status?: string; token?: string; force?: boolean }) {
    const { status, token, force = false } = options ?? {}
    if (!force && isCacheValid.value && withdrawals.value.length > 0) return withdrawals.value
    return handleFetch(isLoading, () => api.getUserWithdrawals(status, token), (data) => (withdrawals.value = data))
  }

  async function fetchDepositById(id: number) {
    return handleFetch(ref(false), () => api.getDepositById(id))
  }

  async function fetchWithdrawalById(id: number) {
    return handleFetch(ref(false), () => api.getWithdrawalById(id))
  }

  async function fetchUserChecks(options?: { status?: string; token?: string; force?: boolean }) {
    const { status, token, force = false } = options ?? {}
    if (!force && isCacheValid.value && checks.value.length > 0) return checks.value
    return handleFetch(isLoading, () => api.getUserChecks(status, token), (data) => (checks.value = data))
  }

  async function fetchUserInvoices(options?: { status?: string; token?: string; force?: boolean }) {
    const { status, token, force = false } = options ?? {}
    if (!force && isCacheValid.value && invoices.value.length > 0) return invoices.value
    return handleFetch(isLoading, () => api.getUserInvoices(status, token), (data) => (invoices.value = data))
  }

  async function fetchTokenTransactions(tokenId: number, options?: { force?: boolean }) {
    try {
      const data = await handleFetch(isLoading, () => api.fetchTokenTransactions(tokenId, options))
      transactions.value = data
      return data
    } catch (error) {
      console.error("Error fetching token transactions:", error)
      historyError.value = 'Failed to load transactions'
      isLoading.value = false  // Reset loading state even in case of error
      return []
    }
  }
  async function refreshHistory() {
    await Promise.all([
      fetchUserDeposits({ force: true }),
      fetchUserWithdrawals({ force: true }),
      fetchUserChecks({ force: true }),
      fetchUserInvoices({ force: true }),
    ])
  }

  function clearHistory() {
    deposits.value = []
    withdrawals.value = []
    checks.value = []
    invoices.value = []
    transactions.value = []
    historyError.value = null
    lastFetched.value = null
    isLoading.value = false
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  function invalidateCache() {
    lastFetched.value = null
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  // =========================
  // RETURN
  // =========================
  return {
    deposits,
    withdrawals,
    checks,
    invoices,
    transactions,
    isLoading,
    historyError,
    lastFetched,

    hasHistory,
    hasTransactions,
    hasError,
    isCacheValid,

    fetchUserDeposits,
    fetchUserWithdrawals,
    fetchDepositById,
    fetchWithdrawalById,
    fetchUserChecks,
    fetchUserInvoices,
    fetchTokenTransactions,
    refreshHistory,
    clearHistory,
    invalidateCache,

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
    groupByDate: api.groupByDate,
  }
})
