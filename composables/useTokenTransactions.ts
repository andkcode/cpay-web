import { ref, computed } from 'vue'
import { useTokenApi } from '@/composables/useTokenApi'
import { useInvoiceApi } from '@/composables/useInvoiceApi'
import { useCheckApi } from '@/composables/useCheckApi'
import { useHistoryApi } from '@/composables/useHistoryApi'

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

const cache: TransactionCache = {}
const isLoading = ref(false)
const error = ref<string | null>(null)

/**
 * Core composable to fetch and manage token transactions + provide all transaction helpers.
 */
export function useTokenTransactions() {
  const tokenApi = useTokenApi()
  const invoiceApi = useInvoiceApi()
  const checkApi = useCheckApi()
  const historyApi = useHistoryApi()

  const transactions = ref<TransactionUI[]>([])

  /** ───────────────────────────────────────────────
   * Transaction Fetching & Caching
   * ─────────────────────────────────────────────── */
  const isCacheValid = (tokenId: number) =>
    cache[tokenId] && Date.now() - cache[tokenId].lastFetched < 1000 * 60 * 5 // 5 min TTL

  const hasTransactions = computed(() => transactions.value.length > 0)
  const hasError = computed(() => !!error.value)

  async function fetchTokenTransactions(tokenId: number, options?: { force?: boolean }): Promise<TransactionUI[]> {
    const force = options?.force ?? false

    if (!force && isCacheValid(tokenId)) {
      transactions.value = cache[tokenId].data
      return transactions.value
    }

    try {
      isLoading.value = true
      error.value = null

      const [token, deposits, withdrawals, invoices, checks] = await Promise.all([
        tokenApi.getTokenById(tokenId),
        invoiceApi.getUserInvoices(),
        checkApi.getUserChecks(),
        historyApi.getUserDeposits(),
        historyApi.getUserWithdrawals()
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
        ...(deposits?.data ?? []).map((t) => mapTx(t, 'deposit')),
        ...(withdrawals?.data ?? []).map((t) => mapTx(t, 'withdrawal')),
        ...(invoices?.data ?? []).map((t) => mapTx(t, 'invoice')),
        ...(checks?.data ?? []).map((t) => mapTx(t, 'check')),
      ].filter((t) => t.token === symbol)

      txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

      cache[tokenId] = { data: txs, lastFetched: Date.now() }
      transactions.value = txs

      return txs
    } catch (err: any) {
      console.error('[useTokenTransactions] fetchTokenTransactions failed:', err)
      error.value = 'Failed to fetch token transactions'
      return []
    } finally {
      isLoading.value = false
    }
  }

  function clearTransactions(tokenId?: number) {
    if (tokenId && cache[tokenId]) delete cache[tokenId]
    else Object.keys(cache).forEach((id) => delete cache[Number(id)])
    transactions.value = []
  }

  function invalidateCache(tokenId?: number) {
    if (tokenId && cache[tokenId]) cache[tokenId].lastFetched = 0
    else Object.keys(cache).forEach((id) => (cache[Number(id)].lastFetched = 0))
  }

  /** ───────────────────────────────────────────────
   * Transaction Helpers (from useTransactionHelpers)
   * ─────────────────────────────────────────────── */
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
      transfer: 'Transfer',
      invoice: 'Invoice',
      check: 'Check',
    }
    return map[type] || 'Transaction'
  }

  function getTransactionIcon(type: string): string {
    const map: Record<string, string> = {
      deposit: 'radix-icons:arrow-down',
      withdrawal: 'radix-icons:arrow-up',
      transfer: 'radix-icons:arrow-right',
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

  /** ───────────────────────────────────────────────
   * Grouping Helper
   * ─────────────────────────────────────────────── */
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

  return {
    // state
    transactions,
    isLoading,
    error,
    hasTransactions,
    hasError,

    // methods
    fetchTokenTransactions,
    clearTransactions,
    invalidateCache,

    // helpers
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
