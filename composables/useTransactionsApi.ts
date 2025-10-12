import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthApi } from './useAuthApi'
import { useTransactionsStore } from '@/stores/useTransactionsStore'
import type { Transaction } from '@/stores/useTransactionsStore'

/**
 * ====== API Response Types ======
 */
interface BaseResponse<T = any> {
  status: string
  message?: string
  data?: T
  success?: boolean
}

interface TransactionsResponse {
  data: Transaction[]
  status: string
  message?: string
}

interface TransactionResponse {
  data: Transaction
  status: string
  message?: string
}

/** Transaction group for display */
export interface TransactionGroup {
  date: string
  displayDate: string
  transactions: Transaction[]
}

/**
 * useTransactionsApi - composable для работы с API транзакций
 * - Использует useAuthApi для автоматической авторизации
 * - Интегрирован с Pinia store (useTransactionsStore)
 * - Содержит хелперы для группировки и форматирования
 */
export function useTransactionsApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()
  const store = useTransactionsStore()
  const { locale, t } = useI18n()

  // ===== API CALLS =====

  /**
   * Fetch all transactions from API
   * @param force - force refetch even if cache is valid
   */
  async function fetchAll(options?: { force?: boolean }): Promise<Transaction[]> {
    const force = options?.force ?? false

    // Check auth
    if (!isAuthenticated()) {
      const error = 'Not authenticated'
      store.setError(error)
      throw new Error(error)
    }

    // Prevent parallel requests
    if (store.isFetching) {
      console.warn('Transaction fetch already in progress, skipping...')
      return store.transactions
    }

    // Check cache validity (optional optimization)
    if (!force && store.isCacheValid(30000) && store.hasTransactions) {
      console.log('Using cached transactions')
      return store.transactions
    }

    store.setFetching(true)
    store.setLoading(true)
    store.setError(null)

    try {
      const response = await fetchWithJwt<TransactionsResponse>('/transactions', {
        method: 'GET',
      })

      const transactions = response?.data ?? []
      store.setTransactions(transactions)
      
      return transactions
    } catch (err: any) {
      const errorMsg = err?.message || 'Failed to fetch transactions'
      store.setError(errorMsg)
      console.error('fetchAll error:', err)
      throw err
    } finally {
      store.setLoading(false)
      store.setFetching(false)
    }
  }

  /**
   * Fetch single transaction by ID
   */
  async function fetchById(id: string | number): Promise<Transaction | null> {
    if (!isAuthenticated()) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetchWithJwt<TransactionResponse>(`/transactions/${id}`, {
        method: 'GET',
      })

      const transaction = response?.data ?? null
      
      // Update in store if exists
      if (transaction) {
        store.updateTransaction(id, transaction)
      }

      return transaction
    } catch (err: any) {
      console.error(`fetchById(${id}) error:`, err)
      
      // Return null for 404s instead of throwing
      if (err?.response?.status === 404 || err?.status === 404) {
        return null
      }
      throw err
    }
  }

  /**
   * Create new transaction
   */
  async function createTransaction(data: Partial<Transaction>): Promise<Transaction> {
    if (!isAuthenticated()) {
      throw new Error('Not authenticated')
    }

    store.setLoading(true)
    store.setError(null)

    try {
      const response = await fetchWithJwt<TransactionResponse>('/transactions', {
        method: 'POST',
        body: data,
      })

      const transaction = response?.data
      if (!transaction) {
        throw new Error(response?.message || 'Failed to create transaction')
      }

      store.addTransaction(transaction)
      return transaction
    } catch (err: any) {
      const errorMsg = err?.message || 'Failed to create transaction'
      store.setError(errorMsg)
      throw err
    } finally {
      store.setLoading(false)
    }
  }

  /**
   * Refresh transactions (force fetch)
   */
  async function refreshTransactions(): Promise<Transaction[]> {
    return fetchAll({ force: true })
  }

  /**
   * Clear transaction data (useful on logout)
   */
  function clearTransactionData() {
    store.clearTransactions()
  }

  // ===== GROUPING & FORMATTING HELPERS =====

  const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1)

  /**
   * Format date for group header
   */
  function formatGroupDate(dateString: string): string {
    const date = new Date(dateString)
    const now = new Date()

    if (date.toDateString() === now.toDateString()) {
      return t('today')
    }

    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    if (date.toDateString() === yesterday.toDateString()) {
      return t('yesterday')
    }

    const day = date.getDate()
    const month = date.toLocaleString(locale.value, { month: 'long' })
    return `${day} ${capitalize(month)}`
  }

  /**
   * Group transactions by date (for display)
   */
  function groupByDate(transactions: Transaction[]): TransactionGroup[] {
    if (!transactions?.length) return []

    const groups = transactions.reduce((acc: TransactionGroup[], tx) => {
      const date = new Date(tx.date).toDateString()
      const existingGroup = acc.find((g) => g.date === date)

      if (existingGroup) {
        existingGroup.transactions.push(tx)
      } else {
        acc.push({
          date,
          displayDate: formatGroupDate(tx.date),
          transactions: [tx],
        })
      }

      return acc
    }, [])

    // Sort groups by date (newest first)
    return groups.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )
  }

  /**
   * Format transaction date (with time)
   */
  function formatTransactionDate(dateString: string): string {
    const date = new Date(dateString)
    const now = new Date()

    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')

    if (date.toDateString() === now.toDateString()) {
      return `${t('todayAt')} ${hours}:${minutes}`
    }

    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    if (date.toDateString() === yesterday.toDateString()) {
      return `${t('yesterdayAt')} ${hours}:${minutes}`
    }

    const day = date.getDate()
    const month = date.toLocaleString(locale.value, { month: 'short' })
    return `${day} ${month} at ${hours}:${minutes}`
  }

  /**
   * Format amount (currency)
   */
  function formatAmount(value: number, decimals = 2): string {
    return Number(value.toFixed(decimals)).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
  }

  // ===== COMPUTED HELPERS FOR UI =====

  /**
   * Get grouped transactions (reactive)
   */
  const transactionGroups = computed(() => {
    return groupByDate(store.transactions)
  })

  /**
   * Get transaction label by type
   */
  function getTransactionLabel(type: string): string {
    const map: Record<string, string> = {
      deposit: t('deposit'),
      withdrawal: t('withdrawal'),
      invoice: t('invoice'),
      check: t('check'),
    }
    return map[type] || type
  }

  /**
   * Get transaction icon by type
   */
  function getTransactionIcon(type: string): string {
    const map: Record<string, string> = {
      deposit: 'radix-icons:arrow-bottom-left',
      withdrawal: 'radix-icons:arrow-top-right',
      invoice: 'bitcoin-icons:send-filled',
      check: 'bitcoin-icons:receive-filled',
    }
    return map[type] || 'radix-icons:question-mark'
  }

  /**
   * Get transaction sign (+ or -)
   */
  function getTransactionSign(tx: Transaction, userId?: number): string {
    switch (tx.type) {
      case 'deposit':
        return '+'
      case 'withdrawal':
        return '-'
      case 'check':
        return Number(tx.creatorTelegramId) === userId ? '-' : '+'
      case 'invoice':
        return Number(tx.creatorTelegramId) === userId ? '+' : '-'
      default:
        return ''
    }
  }

  /**
   * Get transaction color class
   */
  function getTransactionColor(tx: Transaction, userId?: number): string {
    if (tx.type === 'deposit') return 'text-green-500'
    if (tx.type === 'withdrawal') return 'text-white'
    if (tx.type === 'check') {
      return Number(tx.creatorTelegramId) === userId
        ? 'text-white'
        : 'text-green-500'
    }
    if (tx.type === 'invoice') {
      return Number(tx.creatorTelegramId) === userId
        ? 'text-green-500'
        : 'text-white'
    }
    return 'text-white'
  }

  /**
   * Get status label
   */
  function getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      pending: t('pending'),
      completed: t('completed'),
      failed: t('failed'),
      cancelled: t('cancelled'),
    }
    return map[status] || status
  }

  /**
   * Get status color
   */
  function getStatusColor(status: string): string {
    const map: Record<string, string> = {
      pending: 'text-yellow-500',
      completed: 'text-green-500',
      failed: 'text-red-500',
      cancelled: 'text-gray-500',
    }
    return map[status] || 'text-gray-400'
  }

  return {
    // API methods
    fetchAll,
    fetchById,
    createTransaction,
    refreshTransactions,
    clearTransactionData,

    // Grouping & formatting
    groupByDate,
    formatTransactionDate,
    formatAmount,
    formatGroupDate,

    // UI helpers
    transactionGroups,
    getTransactionLabel,
    getTransactionIcon,
    getTransactionSign,
    getTransactionColor,
    getStatusLabel,
    getStatusColor,

    // Store access (reactive)
    loading: computed(() => store.loading),
    error: computed(() => store.error),
    transactions: computed(() => store.transactions),
    hasTransactions: computed(() => store.hasTransactions),
    isFetching: computed(() => store.isFetching),
  }
}