// composables/useDepositHistoryApi.ts
import { useHistoryStore } from '~/stores/history'
import type {
  DepositItem,
  WithdrawalItem,
  PaginatedResponse,
  HistoryQueryParams,
} from '~/stores/history'

/**
 * Composable для работы с историей депозитов и выводов пользователя.
 *
 * 🔒 Безопасность:
 * - Не хранит чувствительные данные в localStorage или sessionStorage.
 * - Работает через HttpOnly cookie (аутентификация — на стороне backend).
 * - Все запросы проходят через Pinia store useHistoryStore(),
 *   который сам использует useAuthApi и HttpOnly cookie.
 *
 * ⚙️ SSR:
 * - Совместим с SSR — store умеет безопасно выполнять запросы с сервера.
 * - При необходимости можно вызывать методы в serverPrefetch().
 */
export function useDepositHistoryApi() {
  const historyStore = useHistoryStore()

  /**
   * Получить страницу депозитов
   * @param params фильтры и пагинация (опционально)
   */
  const getUserDeposits = async (
    params?: HistoryQueryParams
  ): Promise<PaginatedResponse<DepositItem>> => {
    return await historyStore.loadDeposits(params)
  }

  /**
   * Получить страницу выводов
   * @param params фильтры и пагинация (опционально)
   */
  const getUserWithdrawals = async (
    params?: HistoryQueryParams
  ): Promise<PaginatedResponse<WithdrawalItem>> => {
    return await historyStore.loadWithdrawals(params)
  }

  /**
   * Получить детальную информацию по депозиту
   * @param id ID депозита
   */
  const getDepositById = async (id: number): Promise<DepositItem> => {
    return await historyStore.fetchDepositById(id)
  }

  /**
   * Получить детальную информацию по выводу
   * @param id ID вывода
   */
  const getWithdrawalById = async (id: number): Promise<WithdrawalItem> => {
    return await historyStore.fetchWithdrawalById(id)
  }

  /**
   * Управление фильтрами (локально, без запросов)
   */
  const setDepositsFilter = (filter: { status?: string; token?: string }) => {
    historyStore.setDepositsFilter(filter)
  }

  const setWithdrawalsFilter = (filter: { status?: string; token?: string }) => {
    historyStore.setWithdrawalsFilter(filter)
  }

  /**
   * Очистить локальные данные истории (без запросов к backend)
   */
  const clearHistory = () => {
    historyStore.clearLocalHistory()
  }

  return {
    // Основные методы
    getUserDeposits,
    getDepositById,
    getUserWithdrawals,
    getWithdrawalById,

    // Локальные фильтры и reset
    setDepositsFilter,
    setWithdrawalsFilter,
    clearHistory,

    // Прямая ссылка на состояние store (если нужно в шаблоне)
    deposits: historyStore.deposits,
    withdrawals: historyStore.withdrawals,
    loadingDeposits: historyStore.loadingDeposits,
    loadingWithdrawals: historyStore.loadingWithdrawals,
    depositsMeta: historyStore.depositsMeta,
    withdrawalsMeta: historyStore.withdrawalsMeta,
    lastError: historyStore.lastError,
  }
}
