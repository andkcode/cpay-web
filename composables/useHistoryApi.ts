import { ref, computed } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'
import { useTokenApi } from '@/composables/useTokenApi'
import { useInvoiceApi } from '@/composables/useInvoiceApi'
import { useCheckApi } from '@/composables/useCheckApi'
import type { DepositItem } from '@/stores/useHistoryStore'

/* ======================================================
 * ====== TYPES =========================================
 * ====================================================== */

export type TransactionType = 'deposit' | 'withdrawal' | 'invoice' | 'check'
export type TransactionStatus = 'pending' | 'completed' | 'failed' | 'cancelled' | 'unknown'

export interface TransactionUI {
  id: number | string
  publicId: string
  amount: number
  token: string
  tokenId: number
  tokenPrice: number
  date: string
  status: string
  address: string
  type: TransactionType
  creatorTelegramId?: number
  activatedByTelegramId?: number
}

interface TransactionCache {
  [tokenId: number]: {
    data: TransactionUI[]
    lastFetched: number
  }
}

interface HistoryResponse<T> {
  status: string
  data: T
  message?: string
}

/* ======================================================
 * ====== API WRAPPER (LOW-LEVEL) =======================
 * ====================================================== */

export function useHistoryApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  /** Utility for building query params */
  function buildQuery(params: Record<string, any>): string {
    const qs = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        qs.append(key, String(value))
      }
    }
    return qs.toString() ? `?${qs.toString()}` : ''
  }

  /** ====== Deposits ====== */
  async function getUserDeposits(status?: string, token?: string): Promise<DepositItem[]> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    try {
      const query = buildQuery({ status, token })
      const response = await fetchWithJwt<HistoryResponse<DepositItem[]>>(`/deposits/user${query}`, { method: 'GET' })
      return response?.data ?? []
    } catch (err: any) {
      console.error('getUserDeposits error:', err)
      throw new Error(err?.message || 'Failed to fetch user deposits')
    }
  }

  async function getDepositById(id: number): Promise<DepositItem> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    if (!id) throw new Error('Deposit ID is required')
    try {
      const response = await fetchWithJwt<HistoryResponse<DepositItem>>(`/deposits/${id}`, { method: 'GET' })
      return response?.data
    } catch (err: any) {
      console.error(`getDepositById(${id}) error:`, err)
      throw new Error(err?.message || `Failed to fetch deposit with ID ${id}`)
    }
  }

  /** ====== Withdrawals ====== */
  async function getUserWithdrawals(status?: string, token?: string): Promise<DepositItem[]> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    try {
      const query = buildQuery({ status, token })
      const response = await fetchWithJwt<HistoryResponse<DepositItem[]>>(`/withdrawals/user${query}`, { method: 'GET' })
      return response?.data ?? []
    } catch (err: any) {
      console.error('getUserWithdrawals error:', err)
      throw new Error(err?.message || 'Failed to fetch user withdrawals')
    }
  }

  async function getWithdrawalById(id: number): Promise<DepositItem> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    if (!id) throw new Error('Withdrawal ID is required')
    try {
      const response = await fetchWithJwt<HistoryResponse<DepositItem>>(`/withdrawals/${id}`, { method: 'GET' })
      return response?.data
    } catch (err: any) {
      console.error(`getWithdrawalById(${id}) error:`, err)
      throw new Error(err?.message || `Failed to fetch withdrawal with ID ${id}`)
    }
  }

  /* ======================================================
   * ====== TRANSACTIONS HANDLER (HIGH-LEVEL) =============
   * ====================================================== */

  const tokenApi = useTokenApi()
  const invoiceApi = useInvoiceApi()
  const checkApi = useCheckApi()

  const transactions = ref<TransactionUI[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const cache: TransactionCache = {}

  const hasTransactions = computed(() => transactions.value.length > 0)
  const hasError = computed(() => !!error.value)

  const isCacheValid = (tokenId: number) =>
    cache[tokenId] && Date.now() - cache[tokenId].lastFetched < 1000 * 60 * 5 // 5 min TTL

  async function fetchTokenTransactions(tokenId: number, options?: { force?: boolean }): Promise<TransactionUI[]> {
    const force = options?.force ?? false
    if (!force && isCacheValid(tokenId)) {
      transactions.value = cache[tokenId].data
      return transactions.value
    }

    try {
      isLoading.value = true
      error.value = null

      const [token, invoices, checks, deposits, withdrawals] = await Promise.all([
        tokenApi.getTokenById(tokenId),
        invoiceApi.getUserInvoices(),
        checkApi.getUserChecks(),
        getUserDeposits(),
        getUserWithdrawals(),
      ])

      if (!token) return []

      const symbol = token.symbol
      const tokenPrice = token.price || 0

      const mapTx = (tx: any, type: TransactionType): TransactionUI => ({
        id: tx.id,
        publicId: tx.publicId ?? '',
        amount: Number(tx.amount) || 0,
        token: tx.token ?? tx.tokenSymbol ?? '',
        tokenPrice,
        tokenId: tx.tokenId ?? tokenId,
        date: tx.createdAt ?? '',
        status: String(tx.status ?? 'unknown').toLowerCase(),
        address: tx.depositAddress ?? tx.destinationAddress ?? tx.activatedByUsername ?? '',
        type,
        creatorTelegramId: tx.creatorTelegramId,
        activatedByTelegramId: tx.activatedByTelegramId,
      })

      const txs = [
        ...(deposits ?? []).map((t) => mapTx(t, 'deposit')),
        ...(withdrawals ?? []).map((t) => mapTx(t, 'withdrawal')),
        ...(invoices?.data ?? []).map((t) => mapTx(t, 'invoice')),
        ...(checks?.data ?? []).map((t) => mapTx(t, 'check')),
      ].filter((t) => t.token === symbol)

      txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

      cache[tokenId] = { data: txs, lastFetched: Date.now() }
      transactions.value = txs
      return txs
    } catch (err: any) {
      console.error('[useHistoryApi] fetchTokenTransactions failed:', err)
      error.value = 'Failed to fetch token transactions'
      return []
    } finally {
      isLoading.value = false
    }
  }

  /* ======================================================
   * ====== HELPERS =======================================
   * ====================================================== */

  function clearTransactions(tokenId?: number) {
    if (tokenId && cache[tokenId]) delete cache[tokenId]
    else Object.keys(cache).forEach((id) => delete cache[Number(id)])
    transactions.value = []
  }

  function invalidateCache(tokenId?: number) {
    if (tokenId && cache[tokenId]) cache[tokenId].lastFetched = 0
    else Object.keys(cache).forEach((id) => (cache[Number(id)].lastFetched = 0))
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString()
  }

  function formatAmount(amount: number, decimals = 2): string {
    return Number(amount).toFixed(decimals)
  }

  function getTransactionLabel(type: string): string {
    const map: Record<string, string> = {
      deposit: 'Deposit',
      withdrawal: 'Withdrawal',
      invoice: 'Invoice',
      check: 'Check',
    }
    return map[type] || 'Transaction'
  }

  function getTransactionIcon(type: string): string {
    const map: Record<string, string> = {
      deposit: 'radix-icons:arrow-down',
      withdrawal: 'radix-icons:arrow-up',
      invoice: 'radix-icons:file-text',
      check: 'radix-icons:check',
    }
    return map[type] || 'radix-icons:dot-filled'
  }

  function getTransactionSign(tx: any, userId?: number) {
    if (tx.senderId === userId) return '-'
    if (tx.receiverId === userId) return '+'
    return ''
  }

  function getTransactionColor(tx: any, userId?: number): string {
    if (tx.senderId === userId) return 'text-red-500'
    if (tx.receiverId === userId) return 'text-green-500'
    return 'text-white'
  }

  function getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      pending: 'Pending',
      completed: 'Completed',
      failed: 'Failed',
      cancelled: 'Cancelled',
      unknown: 'Unknown',
    }
    return map[status] || 'Unknown'
  }

  function getStatusBgClass(status: string): string {
    const map: Record<string, string> = {
      pending: 'bg-yellow-600',
      completed: 'bg-blue-800',
      failed: 'bg-red-600',
      cancelled: 'bg-gray-600',
      unknown: 'bg-gray-700',
    }
    return map[status] || 'bg-blue-800'
  }

  function getStatusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      pending: 'bg-yellow-500/20 text-yellow-500',
      failed: 'bg-red-500/20 text-red-500',
      cancelled: 'bg-gray-500/20 text-gray-500',
      unknown: 'bg-gray-500/20 text-gray-500',
    }
    return map[status] || 'bg-gray-500/20 text-gray-500'
  }

  const groupedTransactions = computed(() => {
    const groups: Record<string, TransactionUI[]> = {}
    transactions.value.forEach((tx) => {
      const dateKey = new Date(tx.date).toLocaleDateString()
      if (!groups[dateKey]) groups[dateKey] = []
      groups[dateKey].push(tx)
    })
    return Object.entries(groups).map(([date, items]) => ({
      date,
      displayDate: date,
      items,
    }))
  })

  /* ======================================================
   * ====== EXPORTS =======================================
   * ====================================================== */

  return {
    // Auth
    isAuthenticated,

    // Low-level API
    getUserDeposits,
    getUserWithdrawals,
    getDepositById,
    getWithdrawalById,

    // High-level transactions
    transactions,
    isLoading,
    error,
    hasTransactions,
    hasError,
    fetchTokenTransactions,
    clearTransactions,
    invalidateCache,

    // Helpers
    formatDate,
    formatAmount,
    getTransactionLabel,
    getTransactionIcon,
    getTransactionSign,
    getTransactionColor,
    getStatusLabel,
    getStatusBgClass,
    getStatusBadgeClass,
    groupedTransactions,
  }
}
