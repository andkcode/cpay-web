// ~/composables/useWithdrawalApi.ts
import { storeToRefs } from 'pinia'
import { useWithdrawalStore } from '~/stores/withdrawal'
import { useAuthApi } from '~/composables/useAuthApi'
import type {
  Token,
  Chain,
  WithdrawalResponse,
  ApiResponse,
} from '~/stores/withdrawal'

/**
 * Composable для безопасной работы с API вывода средств.
 *
 * ⚠️ ВАЖНО:
 * - Не хранит чувствительные данные (приватные ключи, seed, токены).
 * - Все запросы проходят через backend, аутентификация — только по HttpOnly cookie.
 * - SSR-safe: выполняет вызовы только в клиентской среде, когда это необходимо.
 */
export function useWithdrawalApi() {
  const withdrawalStore = useWithdrawalStore()
  const { issueSecureJwt, detectTelegramUser } = useAuthApi()
  const {
    tokens,
    chains,
    lastWithdrawal,
    isLoading,
    errorMessage,
    availableTokens,
    hasError,
  } = storeToRefs(withdrawalStore)

  /**
   * ============================
   * PUBLIC METHODS
   * ============================
   */

  /**
   * Получить все токены (балансы пользователя)
   */
  const getAllTokens = async (): Promise<void> => {
    await detectTelegramUser() // Убедиться, что Telegram WebApp и user определены
    await withdrawalStore.fetchTokens()
  }

  /**
   * Получить все сети для выбранного токена
   */
  const getChainsForToken = async (
    symbol: string
  ): Promise<ApiResponse<Chain[]>> => {
    await detectTelegramUser()
    await withdrawalStore.fetchChainsForToken(symbol)

    if (hasError.value) {
      return { status: 'error', message: errorMessage.value || 'Failed' }
    }

    return { status: 'success', data: chains.value }
  }

  /**
   * Создать заявку на вывод
   */
  const createWithdrawal = async (
    tokenSymbol: string,
    chainName: string,
    amount: string,
    toAddress: string
  ): Promise<ApiResponse<WithdrawalResponse>> => {
    await detectTelegramUser()
    return await withdrawalStore.createWithdrawal({
      tokenSymbol,
      chainName,
      amount,
      toAddress,
    })
  }

  /**
   * Упрощённый поток: получить цепочки → вывести по первой
   */
  const withdrawToken = async (
    tokenSymbol: string,
    amount: string,
    toAddress: string
  ): Promise<ApiResponse<WithdrawalResponse>> => {
    await detectTelegramUser()
    return await withdrawalStore.withdrawToken(tokenSymbol, amount, toAddress)
  }

  /**
   * Очистить состояние store (например, при выходе)
   */
  const reset = (): void => {
    withdrawalStore.reset()
  }

  /**
   * ⚠️ ВАЖНО:
   * Ни при каких условиях нельзя сохранять токен, приватный ключ
   * или seed-фразу в localStorage, sessionStorage или cookie без HttpOnly.
   * Все секреты должны оставаться только на backend.
   */

  return {
    // данные (реактивные)
    tokens,
    chains,
    lastWithdrawal,
    isLoading,
    errorMessage,
    availableTokens,
    hasError,

    // действия (API-методы)
    getAllTokens,
    getChainsForToken,
    createWithdrawal,
    withdrawToken,
    reset,
  }
}
