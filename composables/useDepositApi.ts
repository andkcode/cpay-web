// composables/useFullDepositApi.ts
import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'
import { useDepositStore } from '~/stores/deposit'

/**
 * Composable для работы с депозитами.
 * Работает в связке с Pinia store (useDepositStore),
 * но также предоставляет доступ к "низкоуровневым" API-методам.
 *
 * Безопасность:
 * - Не хранит приватные данные, seed-фразы или токены.
 * - Работает только через защищённый backend с HttpOnly cookie.
 * - XSS-защита: не вставляйте данные из сервера в DOM без санации.
 */
export function useFullDepositApi() {
  const config = useRuntimeConfig()
  const { issueSecureJwt } = useAuthApi()
  const depositStore = useDepositStore()

  /**
   * Универсальная функция для получения заголовков с JWT (если используется Bearer).
   * В твоём случае — JWT хранится как HttpOnly cookie, но при необходимости
   * можно добавить Authorization header.
   */
  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    // Если сервер требует Bearer токен — получаем его через backend
    const issued = await issueSecureJwt()
    return { Authorization: `Bearer ${issued.bearer}` }
  }

  // --------------------------------------------------------------------------
  // RAW API calls (низкоуровневые методы, используются внутри store)
  // --------------------------------------------------------------------------

  /** Получить все доступные токены */
  const getAllTokens = async () => {
    return await $fetch(`${config.public.apiBase}/tokens`, {
      method: 'GET',
      headers: await getAuthHeaders(),
      credentials: 'include', // важно для HttpOnly cookie
    })
  }

  /** Получить список сетей для конкретного токена */
  const getChainsForToken = async (symbol: string) => {
    return await $fetch(`${config.public.apiBase}/tokens/${symbol}/chains`, {
      method: 'GET',
      headers: await getAuthHeaders(),
      credentials: 'include',
    })
  }

  /** Получить депозитный адрес для конкретной сети */
  const getDepositAddress = async (chainName: string) => {
    return await $fetch(`${config.public.apiBase}/deposits/address`, {
      method: 'GET',
      headers: await getAuthHeaders(),
      credentials: 'include',
      params: { chainName },
    })
  }

  /** Получить QR-код для депозита */
  const getDepositQr = async (chainName: string, tokenSymbol: string, address: string) => {
    const blob = await $fetch(`${config.public.apiBase}/deposits/qr`, {
      method: 'GET',
      headers: await getAuthHeaders(),
      credentials: 'include',
      params: { chainName, tokenSymbol, address },
    })
    return blob?.data ? `data:image/png;base64,${blob.data}` : null
  }

  // --------------------------------------------------------------------------
  // HIGH-LEVEL FLOW — thin wrappers around store
  // --------------------------------------------------------------------------

  /**
   * Получить и закешировать список токенов через store
   */
  const loadTokens = async (force = false) => {
    return await depositStore.loadTokens(force)
  }

  /**
   * Получить и закешировать список сетей для токена
   */
  const loadChainsForToken = async (symbol: string, force = false) => {
    return await depositStore.loadChainsForToken(symbol, force)
  }

  /**
   * Получить адрес и QR для депозита (всё через store)
   */
  const fetchDepositWithQr = async (chainName: string, tokenSymbol: string) => {
    return await depositStore.fetchDepositWithQr(chainName, tokenSymbol)
  }

  /**
   * Очистить кэш чувствительных данных (например, при выходе пользователя)
   */
  const clearDepositCache = () => {
    depositStore.clearSensitiveCache()
  }

  return {
    // API-level methods (низкоуровневые)
    getAllTokens,
    getChainsForToken,
    getDepositAddress,
    getDepositQr,

    // Store-level methods (высокоуровневые, бизнес-логика)
    loadTokens,
    loadChainsForToken,
    fetchDepositWithQr,
    clearDepositCache,

    // Прокидываем реактивное состояние store для удобства
    tokens: depositStore.tokens,
    chainsByToken: depositStore.chainsByToken,
    depositAddress: depositStore.depositAddress,
    depositQrDataUrl: depositStore.depositQrDataUrl,
    isLoading: depositStore.isLoading,
    error: depositStore.error,
  }
}
