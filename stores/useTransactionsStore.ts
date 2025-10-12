import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/** Transaction types */
export type TransactionType = 'deposit' | 'withdrawal' | 'invoice' | 'check'
export type TransactionStatus = 'pending' | 'completed' | 'failed' | 'cancelled'

export interface Transaction {
  id: string | number
  publicId?: string
  type: TransactionType
  status: TransactionStatus
  amount: number
  token: string
  tokenPrice?: number
  date: string
  creatorTelegramId?: number
  recipientTelegramId?: number
  description?: string
  // Any other fields from your API
}

/**
 * Pinia store для управления транзакциями
 * - Хранит список транзакций в памяти
 * - Управляет состоянием загрузки и ошибок
 * - Интегрируется с useAuthApi через composable
 * - SSR-friendly (не использует localStorage/sessionStorage для бизнес-данных)
 */
export const useTransactionsStore = defineStore('transactions', () => {
  // ===== STATE =====
  const transactions = ref<Transaction[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  
  // Кеш последнего успешного запроса (timestamp)
  const lastFetchTime = ref<number | null>(null)
  // Флаг для предотвращения повторных параллельных запросов
  const isFetching = ref(false)

  // ===== COMPUTED =====
  const hasTransactions = computed(() => transactions.value.length > 0)
  
  const sortedTransactions = computed(() => {
    return [...transactions.value].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )
  })

  // Группировка по статусам
  const transactionsByStatus = computed(() => {
    return transactions.value.reduce((acc, tx) => {
      if (!acc[tx.status]) acc[tx.status] = []
      acc[tx.status].push(tx)
      return acc
    }, {} as Record<TransactionStatus, Transaction[]>)
  })

  // ===== ACTIONS =====
  
  /**
   * Установить список транзакций (из API)
   */
  function setTransactions(data: Transaction[]) {
    transactions.value = data
    lastFetchTime.value = Date.now()
  }

  /**
   * Добавить одну транзакцию (например, после создания)
   */
  function addTransaction(tx: Transaction) {
    // Проверка на дубликаты
    const exists = transactions.value.some(
      (t) => t.id === tx.id || (tx.publicId && t.publicId === tx.publicId)
    )
    if (!exists) {
      transactions.value.unshift(tx) // добавляем в начало (самая свежая)
    }
  }

  /**
   * Обновить существующую транзакцию (например, статус изменился)
   */
  function updateTransaction(id: string | number, updates: Partial<Transaction>) {
    const index = transactions.value.findIndex((t) => t.id === id)
    if (index !== -1) {
      transactions.value[index] = { ...transactions.value[index], ...updates }
    }
  }

  /**
   * Удалить транзакцию
   */
  function removeTransaction(id: string | number) {
    transactions.value = transactions.value.filter((t) => t.id !== id)
  }

  /**
   * Очистить все транзакции (при logout)
   */
  function clearTransactions() {
    transactions.value = []
    lastFetchTime.value = null
    error.value = null
    loading.value = false
    isFetching.value = false
  }

  /**
   * Установить состояние загрузки
   */
  function setLoading(state: boolean) {
    loading.value = state
  }

  /**
   * Установить ошибку
   */
  function setError(err: string | null) {
    error.value = err
  }

  /**
   * Установить флаг fetching (для предотвращения параллельных запросов)
   */
  function setFetching(state: boolean) {
    isFetching.value = state
  }

  /**
   * Проверка актуальности кеша (опционально, для оптимизации)
   * @param maxAgeMs - максимальный возраст кеша в миллисекундах
   */
  function isCacheValid(maxAgeMs = 30000): boolean {
    if (!lastFetchTime.value) return false
    return Date.now() - lastFetchTime.value < maxAgeMs
  }

  return {
    // state
    transactions: sortedTransactions, // экспортируем отсортированную версию
    loading,
    error,
    isFetching,
    lastFetchTime,
    
    // computed
    hasTransactions,
    transactionsByStatus,
    
    // actions
    setTransactions,
    addTransaction,
    updateTransaction,
    removeTransaction,
    clearTransactions,
    setLoading,
    setError,
    setFetching,
    isCacheValid,
  }
})