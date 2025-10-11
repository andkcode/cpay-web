// composables/useBalanceApi.ts
import { useWalletStore } from '~/stores/balance'
import type { BalanceResponse } from '~/stores/balance'

/**
 * Composable для работы с балансами пользователя
 * Легковесная надстройка над Pinia store — управляет загрузкой, кэшированием и обновлением
 */
export function useBalanceApi() {
  const walletStore = useWalletStore()

  /**
   * Получение балансов пользователя.
   * Если данные уже есть — возвращает кэшированные.
   * Если нет или устарели — вызывает fetchBalances() из store.
   */
  const getBalances = async (force = false): Promise<BalanceResponse> => {
    try {
      // SSR safety check
      if (typeof window === 'undefined') {
        return { success: false, message: 'Cannot get balances on server' }
      }

      // Используем кэшированные данные, если не принудительно
      if (!force && walletStore.hasBalances && !walletStore.error) {
        return { success: true, data: walletStore.balances }
      }

      // Загружаем с backend через store
      const response = await walletStore.fetchBalances()
      return response
    } catch (err: any) {
      console.error('❌ useBalanceApi.getBalances error:', err)
      return { success: false, message: err?.message || 'Failed to get balances' }
    }
  }

  /**
   * Принудительное обновление балансов
   */
  const refreshBalances = async (): Promise<BalanceResponse> => {
    return await walletStore.refreshBalances()
  }

  /**
   * Очистка данных (например, при logout)
   */
  const clearBalances = () => {
    walletStore.clearBalances()
  }

  /**
   * Getter для общего баланса (реактивный computed)
   */
  const getTotalBalance = () => walletStore.totalBalance

  /**
   * Getter для форматированного общего баланса
   */
  const getFormattedTotal = () => walletStore.formattedTotal

  /**
   * Флаг состояния загрузки
   */
  const isLoading = () => walletStore.loading

  /**
   * Последняя ошибка (если была)
   */
  const getError = () => walletStore.error

  return {
    // методы
    getBalances,
    refreshBalances,
    clearBalances,

    // геттеры
    getTotalBalance,
    getFormattedTotal,
    isLoading,
    getError,

    // реактивные ссылки (напрямую из store)
    balances: walletStore.balances,
    lastUpdated: walletStore.lastUpdated,
  }
}
