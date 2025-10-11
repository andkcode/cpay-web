// composables/useTokenApi.ts
import { useTokenStore } from '~/stores/token'
import type { Token, Chain } from '~/stores/token'

/**
 * Composable для работы с токенами и цепочками
 * Использует Pinia store для state и кеша
 * Все запросы проходят через безопасный authApi внутри store
 */
export function useTokenApi() {
  const tokenStore = useTokenStore()

  /**
   * Получение всех токенов
   * Если уже загружены в store — возвращает локальные данные
   * Иначе — делает API-запрос через Pinia store
   */
  const getAllTokens = async (): Promise<Token[]> => {
    return tokenStore.fetchAllTokens()
  }

  /**
   * Получение токена по id
   */
  const getTokenById = async (id: number): Promise<Token | null> => {
    return tokenStore.fetchTokenById(id)
  }

  /**
   * Получение цепочек для конкретного токена
   * Кешируется в store
   */
  const getChainsForToken = async (symbol: string): Promise<Chain[]> => {
    return tokenStore.fetchChainsForToken(symbol)
  }

  /**
   * Computed getter для быстрого доступа к токенам по символу
   */
  const getTokenMap = () => tokenStore.tokenMap

  return {
    getAllTokens,
    getTokenById,
    getChainsForToken,
    getTokenMap,
    isLoadingTokens: tokenStore.isLoadingTokens,
    isLoadingChains: tokenStore.isLoadingChains,
    tokens: tokenStore.tokens,
    chains: tokenStore.chains,
  }
}
