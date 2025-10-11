// composables/useBalanceApi.ts
import { computed, ref } from 'vue'
import { useWalletStore } from '~/stores/balance'
import type { BalanceResponse } from '~/stores/balance'

export function useBalanceApi() {
  const walletStore = useWalletStore()
  const loading = ref(false)
  const error = ref<string | null>(null)

  /** Получение балансов пользователя */
  const getBalances = async (force = false): Promise<BalanceResponse> => {
    if (typeof window === 'undefined') {
      return { success: false, message: 'Cannot fetch balances on server' }
    }

    if (!force && walletStore.balances.length > 0 && !error.value) {
      return { success: true, data: walletStore.balances }
    }

    loading.value = true
    error.value = null

    try {
      const response = await walletStore.fetchBalances()
      if (!response.success) error.value = response.message || 'Failed to fetch balances'
      return response
    } catch (err: any) {
      error.value = err?.message || 'Failed to fetch balances'
      return { success: false, message: error.value }
    } finally {
      loading.value = false
    }
  }

  /** Принудительное обновление балансов */
  const refreshBalances = async (): Promise<BalanceResponse> => getBalances(true)

  /** Очистка данных при logout */
  const clearBalances = () => {
    walletStore.balances = []
    error.value = null
  }

  /** Реактивные геттеры */
  const getTotalBalance = computed(() => walletStore.totalBalance)
  const balances = computed(() => walletStore.balances)
  const isLoading = computed(() => loading.value)
  const getError = computed(() => error.value)

  return {
    // методы
    getBalances,
    refreshBalances,
    clearBalances,

    // геттеры
    getTotalBalance,
    balances,
    isLoading,
    getError,
  }
}
