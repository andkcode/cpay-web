import { useAuthApi } from './useAuthApi'
import { useTokenStore } from '@/stores/useTokenStore'
import type { Token, Chain } from '@/stores/useTokenStore'
import { useRuntimeConfig } from '#app'

/**
 * ====== API Response Types ======
 */

interface TokensResponse {
  data: Token[]
  status: string
  message?: string
}

interface ChainsResponse {
  data: Chain[]
  status: string
  message?: string
}

interface TokenByIdResponse {
  data: Token
  status: string
  message?: string
}

/**
 * ====== useTokenApi Composable ======
 * Handles all token-related API calls with automatic JWT refresh
 * Integrates with Pinia store for state management
 */
export function useTokenApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()
  const config = useRuntimeConfig()
  const tokenStore = useTokenStore()

  /**
   * Fetch all tokens from API
   * Automatically updates store with results
   * Uses cache if valid and not forced
   */
  const getAllTokens = async (options?: { force?: boolean }): Promise<Token[]> => {
    const force = options?.force ?? false

    // Return cached if valid and not forcing refresh
    if (!force && tokenStore.isCacheValid && tokenStore.hasTokens) {
      return tokenStore.tokens
    }

    // Check auth
    if (!isAuthenticated) {
      const error = 'Not authenticated'
      tokenStore.setTokensError(error)
      throw new Error(error)
    }

    try {
      tokenStore.setLoadingTokens(true)
      tokenStore.setTokensError(null)

      const response = await fetchWithJwt<TokensResponse>('/tokens', {
        method: 'GET',
      })

      const tokens = response?.data ?? []
      tokenStore.setTokens(tokens)

      return tokens
    } catch (err: any) {
      const errorMsg = err?.message || 'Failed to fetch tokens'
      tokenStore.setTokensError(errorMsg)
      // eslint-disable-next-line no-console
      console.error('getAllTokens error:', err)
      throw err
    } finally {
      tokenStore.setLoadingTokens(false)
    }
  }

  /**
   * Fetch chains for a specific token symbol
   * Caches results in store
   */
  const getChainsForToken = async (
    symbol: string,
    options?: { force?: boolean }
  ): Promise<Chain[]> => {
    const force = options?.force ?? false
    const normalizedSymbol = symbol.toLowerCase()

    // Return cached if exists and not forcing
    if (!force) {
      const cached = tokenStore.getCachedChains(normalizedSymbol)
      if (cached) {
        return cached
      }
    }

    // Check auth
    if (!isAuthenticated) {
      const error = 'Not authenticated'
      tokenStore.setChainsError(symbol, error)
      throw new Error(error)
    }

    try {
      tokenStore.setLoadingChains(symbol, true)
      tokenStore.setChainsError(symbol, null)

      const response = await fetchWithJwt<ChainsResponse>(`${config.public.apiBase}/tokens/${symbol}/chains`, {
        method: 'GET',
      })

      const chains = response?.data ?? []
      tokenStore.setCachedChains(symbol, chains)

      return chains
    } catch (err: any) {
      const errorMsg = err?.message || `Failed to fetch chains for ${symbol}`
      tokenStore.setChainsError(symbol, errorMsg)
      // eslint-disable-next-line no-console
      console.error(`getChainsForToken(${symbol}) error:`, err)
      throw err
    } finally {
      tokenStore.setLoadingChains(symbol, false)
    }
  }

  /**
   * Fetch token by ID
   * Caches result in store
   */
  const getTokenById = async (
    id: number,
    options?: { force?: boolean }
  ): Promise<Token | null> => {
    const force = options?.force ?? false

    // Return cached if exists and not forcing
    if (!force) {
      const cached = tokenStore.getCachedTokenById(id)
      if (cached) {
        return cached
      }
    }

    // Check auth
    if (!isAuthenticated) {
      const error = 'Not authenticated'
      tokenStore.setTokenByIdError(id, error)
      throw new Error(error)
    }

    try {
      tokenStore.setLoadingTokenById(id, true)
      tokenStore.setTokenByIdError(id, null)

      const response = await fetchWithJwt<TokenByIdResponse>(`${config.public.apiBase}/tokens/${id}`, {
        method: 'GET',
      })

      const token = response?.data ?? null
      if (token) {
        tokenStore.setCachedToken(token)
      }

      return token
    } catch (err: any) {
      const errorMsg = err?.message || `Failed to fetch token ${id}`
      tokenStore.setTokenByIdError(id, errorMsg)
      // eslint-disable-next-line no-console
      console.error(`getTokenById(${id}) error:`, err)
      
      // Return null instead of throwing for 404s
      if (err?.response?.status === 404 || err?.status === 404) {
        return null
      }
      throw err
    } finally {
      tokenStore.setLoadingTokenById(id, false)
    }
  }

  /**
   * Refresh all tokens (force fetch)
   */
  const refreshTokens = async (): Promise<Token[]> => {
    return getAllTokens({ force: true })
  }

  /**
   * Clear token store (useful on logout)
   */
  const clearTokenData = () => {
    tokenStore.clearTokens()
  }

  /**
   * Invalidate cache (force refetch on next call)
   */
  const invalidateTokenCache = () => {
    tokenStore.invalidateCache()
  }

  return {
    // API methods
    getAllTokens,
    getChainsForToken,
    getTokenById,
    refreshTokens,
    
    // Store management
    clearTokenData,
    invalidateTokenCache,
    
    // Direct store access for components (reactive)
    get tokens() {
      return tokenStore.tokens
    },
    get isLoadingTokens() {
      return tokenStore.isLoadingTokens
    },
    get tokensError() {
      return tokenStore.tokensError
    },
    get hasTokens() {
      return tokenStore.hasTokens
    },
    
    // Helper methods
    getTokenBySymbol: (symbol: string) => tokenStore.getTokenBySymbol(symbol),
    getCachedTokenById: (id: number) => tokenStore.getCachedTokenById(id),
    getCachedChains: (symbol: string) => tokenStore.getCachedChains(symbol),
    isChainLoading: (symbol: string) => tokenStore.isChainLoading(symbol),
    isTokenByIdLoading: (id: number) => tokenStore.isTokenByIdLoading(id),
  }
}