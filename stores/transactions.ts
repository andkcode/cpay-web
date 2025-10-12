// ~/stores/transactions.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthApi } from '~/composables/useAuthApi'
import { useRuntimeConfig } from '#app'

/**
 * Типы данных, возвращаемых с backend
 */
export interface Transaction {
  id: string
  type: 'deposit' | 'withdrawal' | 'invoice' | 'check'
  token: string
  amount: number
  status: 'pending' | 'completed' | 'failed'
  createdAt: string
  updatedAt?: string
  txHash?: string
  from?: string
  to?: string
  note?: string
}

export interface TransactionGroup {
  date: string // YYYY-MM-DD
  items: Transaction[]
}

/**
 * Ответ от API
 */
interface TransactionsResponse {
  status: 'success' | 'error'
  data?: Transaction[]
  message?: string
}

/**
 * Pinia store для истории транзакций
 */
export const useTransactionsStore = defineStore('transactions', () => {
  const { fetchWithJwt } = useAuthApi()
  const config = useRuntimeConfig()

  const transactions = ref<Transaction[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const lastFetched = ref<number | null>(null) // timestamp для кэша

  /**
   * Получить все транзакции (объединённый endpoint)
   * или универсальный /api/transactions
   */
  const fetchAll = async (force = false) => {
    if (loading.value) return
    if (!force && lastFetched.value && Date.now() - lastFetched.value < 30_000) {
      // кеш на 30 секунд
      return
    }
    loading.value = true
    error.value = null
    try {
      const res = await fetchWithJwt<TransactionsResponse>(`${config.public.apiBase}/transactions`)
      if (res.status === 'success' && res.data) {
        transactions.value = res.data
        lastFetched.value = Date.now()
      } else {
        error.value = res.message || 'Ошибка загрузки транзакций'
      }
    } catch (err: any) {
      console.error('Fetch transactions error:', err)
      error.value = 'Ошибка соединения'
    } finally {
      loading.value = false
    }
  }

  /**
   * Получить транзакцию по id
   */
  const fetchById = async (id: string): Promise<Transaction | null> => {
    loading.value = true
    error.value = null
    try {
      const res = await fetchWithJwt<{ status: string; data?: Transaction; message?: string }>(
        `${config.public.apiBase}/transactions/${id}`
      )
      if (res.status === 'success' && res.data) {
        // обновим кэш
        const idx = transactions.value.findIndex(t => t.id === id)
        if (idx !== -1) transactions.value[idx] = res.data
        else transactions.value.push(res.data)
        return res.data
      } else {
        error.value = res.message || 'Не удалось получить транзакцию'
        return null
      }
    } catch (err: any) {
      console.error('Fetch transaction by id error:', err)
      error.value = 'Ошибка соединения'
      return null
    } finally {
      loading.value = false
    }
  }

  /**
   * Сгруппированные транзакции по дате
   */
  const grouped = computed<TransactionGroup[]>(() => {
    const map = new Map<string, Transaction[]>()
    for (const tx of transactions.value) {
      const date = tx.createdAt.slice(0, 10)
      if (!map.has(date)) map.set(date, [])
      map.get(date)!.push(tx)
    }
    return Array.from(map.entries()).map(([date, items]) => ({
      date,
      items: items.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    }))
  })

  /**
   * Отфильтровать по типу
   */
  const filterByType = (type: Transaction['type']) =>
    computed(() => transactions.value.filter(tx => tx.type === type))

  /**
   * Очистить кэш
   */
  const clear = () => {
    transactions.value = []
    error.value = null
    lastFetched.value = null
  }

  return {
    transactions,
    loading,
    error,
    grouped,
    fetchAll,
    fetchById,
    filterByType,
    clear,
  }
})
