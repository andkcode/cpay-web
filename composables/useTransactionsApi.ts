// ~/composables/useTransactionApi.ts
import { ref, computed } from 'vue'
import { useAuthApi } from '~/composables/useAuthApi'
import type { Transaction, TransactionGroup } from '~/stores/transactions'
import { useI18n } from 'vue-i18n'

interface TransactionsResponse {
  status: 'success' | 'error'
  data?: Transaction[]
  message?: string
}

interface TransactionResponse {
  status: 'success' | 'error'
  data?: Transaction
  message?: string
}

/**
 * Универсальный composable для работы с API транзакций
 * — используется внутри стора и в компонентах напрямую
 */
export function useTransactionApi() {
  const { fetchWithJwt } = useAuthApi()
  const { locale, t } = useI18n()

  const transactions = ref<Transaction[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  /**
   * =====================
   *   FETCH TRANSACTIONS
   * =====================
   */
  const fetchAll = async (force = false): Promise<Transaction[]> => {
    if (loading.value) return transactions.value
    if (!force && lastFetched.value && Date.now() - lastFetched.value < 30_000) {
      // кэш на 30 секунд
      return transactions.value
    }

    loading.value = true
    error.value = null
    try {
      const res = await fetchWithJwt<TransactionsResponse>('/api/transactions')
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

    return transactions.value
  }

  /**
   * =====================
   *   FETCH BY ID
   * =====================
   */
  const fetchById = async (id: string): Promise<Transaction | null> => {
    loading.value = true
    error.value = null
    try {
      const res = await fetchWithJwt<TransactionResponse>(`/api/transactions/${id}`)
      if (res.status === 'success' && res.data) {
        const existingIdx = transactions.value.findIndex(t => t.id === id)
        if (existingIdx !== -1) transactions.value[existingIdx] = res.data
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
   * =====================
   *   GROUPING BY DATE
   * =====================
   */
  const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1)

  const formatGroupDate = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()

    if (date.toDateString() === now.toDateString()) return t('today')
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)
    if (date.toDateString() === yesterday.toDateString()) return t('yesterday')

    const day = date.getDate()
    const month = date.toLocaleString(locale.value, { month: 'long' })
    return `${day} ${capitalize(month)}`
  }

  const groupByDate = (list: Transaction[]): TransactionGroup[] => {
    if (!list?.length) return []

    const map = new Map<string, Transaction[]>()
    for (const tx of list) {
      const date = tx.createdAt.slice(0, 10)
      if (!map.has(date)) map.set(date, [])
      map.get(date)!.push(tx)
    }

    return Array.from(map.entries())
      .map(([date, items]) => ({
        date,
        displayDate: formatGroupDate(date),
        transactions: items.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }

  /**
   * =====================
   *   FILTER HELPERS
   * =====================
   */
  const filterByType = (type: Transaction['type']) =>
    computed(() => transactions.value.filter(tx => tx.type === type))

  /**
   * =====================
   *   CLEAR CACHE
   * =====================
   */
  const clear = () => {
    transactions.value = []
    lastFetched.value = null
    error.value = null
  }

  return {
    transactions,
    loading,
    error,

    fetchAll,
    fetchById,

    groupByDate,
    filterByType,

    clear,
  }
}
