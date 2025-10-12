// composables/useDepositApi.ts
import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'
import { useDepositStore } from '@/stores/useDepositStore'
import type { Token, Chain, DepositAddress, DepositWithQr } from '@/stores/useDepositStore'

interface BaseResponse<T = any> {
  status: string
  message?: string
  data?: T
}

/**
 * useDepositApi - композабл для работы с депозитами через Pinia store
 * 
 * Преимущества:
 * - Автоматическое кэширование через store
 * - Авто-обновление токена через useAuthApi
 * - Реактивные loading/error состояния
 * - Мемоизация запросов
 * - SSR-friendly
 */
export function useDepositApi() {
  const config = useRuntimeConfig()
  const { fetchWithJwt } = useAuthApi()
  const store = useDepositStore()

  /**
   * Получить все доступные токены
   * @returns Массив токенов или использует кэшированные данные
   */
  const getAllTokens = async (forceRefresh = false): Promise<Token[]> => {
    // Return cached if valid and not forcing refresh
    if (!forceRefresh && store.hasTokens && !store.shouldRefetchTokens()) {
      return store.tokens
    }

    // Already loading - return cached or wait
    if (store.loadingTokens) {
      return store.tokens
    }

    store.loadingTokens = true

    try {
      const response = await fetchWithJwt<Token[]>('/tokens', {
        method: 'GET',
      })

      if (response.status === 'success' && response.data) {
        store.setTokens(response.data)
        return response.data
      }

      throw new Error(response.message || 'Failed to fetch tokens')
    } catch (error) {
      store.tokensError = error as Error
      throw error
    } finally {
      store.loadingTokens = false
    }
  }

  /**
   * Получить список сетей для конкретного токена
   * @param symbol - Символ токена (например, 'USDT')
   * @param forceRefresh - Принудительно обновить данные
   */
  const getChainsForToken = async (symbol: string, forceRefresh = false): Promise<Chain[]> => {
    if (!symbol) throw new Error('Token symbol is required')

    // Return cached if valid and not forcing refresh
    const cached = store.getCachedChains(symbol)
    if (!forceRefresh && cached) {
      return cached
    }

    // Already loading this symbol
    if (store.isLoadingChains(symbol)) {
      return cached || []
    }

    store.setLoadingChains(symbol, true)

    try {
      const response = await fetchWithJwt<Chain[]>(`/tokens/${symbol}/chains`, {
        method: 'GET',
      })

      if (response.status === 'success' && response.data) {
        store.setCachedChains(symbol, response.data)
        return response.data
      }

      throw new Error(response.message || 'Failed to fetch chains')
    } catch (error) {
      store.setChainError(symbol, error as Error)
      throw error
    } finally {
      store.setLoadingChains(symbol, false)
    }
  }

  /**
   * Получить адрес депозита для конкретной сети
   * @param chainName - Название сети (например, 'Polygon')
   * @param forceRefresh - Принудительно обновить данные
   */
  const getDepositAddress = async (chainName: string, forceRefresh = false): Promise<string> => {
    if (!chainName) throw new Error('Chain name is required')

    // Return cached if valid and not forcing refresh
    const cached = store.getCachedDepositAddress(chainName)
    if (!forceRefresh && cached) {
      return cached.address
    }

    // Already loading this chain
    if (store.isLoadingDeposit(chainName)) {
      return cached?.address || ''
    }

    store.setLoadingDeposit(chainName, true)

    try {
      const response = await fetchWithJwt<string>('/deposits/address', {
        method: 'GET',
        params: { chainName },
      })

      if (response.status === 'success' && response.data) {
        const depositAddress: DepositAddress = {
          address: response.data,
          chainName,
        }
        store.setCachedDepositAddress(chainName, depositAddress)
        return response.data
      }

      throw new Error(response.message || 'Failed to fetch deposit address')
    } catch (error) {
      store.setDepositError(chainName, error as Error)
      throw error
    } finally {
      store.setLoadingDeposit(chainName, false)
    }
  }

  /**
   * Получить QR-код для депозита
   * @param chainName - Название сети
   * @param tokenSymbol - Символ токена
   * @param address - Адрес депозита
   * @param forceRefresh - Принудительно обновить данные
   */
  const getDepositQr = async (
    chainName: string,
    tokenSymbol: string,
    address: string,
    forceRefresh = false
  ): Promise<string | null> => {
    if (!chainName || !tokenSymbol || !address) {
      throw new Error('Chain name, token symbol, and address are required')
    }

    // Return cached QR if valid and not forcing refresh
    const cached = store.getCachedQr(chainName, tokenSymbol, address)
    if (!forceRefresh && cached) {
      return cached
    }

    try {
      const response = await fetchWithJwt<{ data?: string }>('/deposits/qr', {
        method: 'GET',
        params: { chainName, tokenSymbol, address },
      })

      if (response.status === 'success' && response.data?.data) {
        const qrDataUrl = `data:image/png;base64,${response.data.data}`
        store.setCachedQr(chainName, tokenSymbol, address, qrDataUrl)
        return qrDataUrl
      }

      return null
    } catch (error) {
      // QR generation errors are non-critical - log but don't throw
      // eslint-disable-next-line no-console
      console.warn('QR code generation failed:', error)
      return null
    }
  }

  /**
   * Полный flow: получить адрес депозита + QR-код
   * @param chainName - Название сети
   * @param tokenSymbol - Символ токена
   * @param forceRefresh - Принудительно обновить данные
   */
  const getDepositWithQr = async (
    chainName: string,
    tokenSymbol: string,
    forceRefresh = false
  ): Promise<DepositWithQr> => {
    if (!chainName || !tokenSymbol) {
      throw new Error('Chain name and token symbol are required')
    }

    // Get deposit address (uses cache if available)
    const address = await getDepositAddress(chainName, forceRefresh)

    // Get QR code (uses cache if available, non-blocking on error)
    const qrDataUrl = await getDepositQr(chainName, tokenSymbol, address, forceRefresh)

    return {
      address,
      qrDataUrl,
      chainName,
      tokenSymbol,
    }
  }

  /**
   * Предзагрузить данные токенов (без блокировки UI)
   */
  const preloadTokens = () => {
    if (!store.hasTokens || store.shouldRefetchTokens()) {
      getAllTokens().catch((error) => {
        // eslint-disable-next-line no-console
        console.warn('Token preload failed:', error)
      })
    }
  }

  /**
   * Предзагрузить chains для популярных токенов
   * @param symbols - Массив символов токенов для предзагрузки
   */
  const preloadChains = (symbols: string[]) => {
    symbols.forEach((symbol) => {
      if (!store.getCachedChains(symbol)) {
        getChainsForToken(symbol).catch((error) => {
          // eslint-disable-next-line no-console
          console.warn(`Chain preload failed for ${symbol}:`, error)
        })
      }
    })
  }

  /**
   * Инвалидировать все кэши (вызывать при logout)
   */
  const invalidateAllCaches = () => {
    store.invalidateAll()
  }

  return {
    // API methods
    getAllTokens,
    getChainsForToken,
    getDepositAddress,
    getDepositQr,
    getDepositWithQr,

    // Utility methods
    preloadTokens,
    preloadChains,
    invalidateAllCaches,

    // Store state (reactive)
    tokens: store.tokens,
    loadingTokens: store.loadingTokens,
    tokensError: store.tokensError,
    isLoadingAny: store.isLoadingAny,
    hasTokens: store.hasTokens,

    // Helpers for component usage
    isLoadingChains: (symbol: string) => store.isLoadingChains(symbol),
    isLoadingDeposit: (chainName: string) => store.isLoadingDeposit(chainName),
    getChainError: (symbol: string) => store.getChainError(symbol),
    getDepositError: (chainName: string) => store.getDepositError(chainName),
  }
}