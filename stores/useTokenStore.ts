import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Ref, ComputedRef } from 'vue'

/**
 * ====== Types ======
 */
export interface Token {
  id: number
  symbol: string
  name: string
  decimals: number
  minDeposit: number
  price: number
  changePrice: number
  withdrawalFee: number
  imageBase64?: string
  imageType?: string
  minWithdrawal: number
}

export interface Chain {
  id: number
  name: string
  fullName: string
  symbol: string
  networkId: string
  imageBase64?: string
  imageType?: string
  isTestnet: boolean
}

/**
 * ====== Store ======
 */
export const useTokenStore = defineStore('tokens', () => {
  // ----- State -----
  const tokens: Ref<Token[]> = ref([])
  const tokenCache: Ref<Map<number, Token>> = ref(new Map())
  const chainCache: Ref<Map<string, Chain[]>> = ref(new Map())
  
  // Loading states
  const isLoadingTokens = ref(false)
  const isLoadingChains: Ref<Map<string, boolean>> = ref(new Map())
  const isLoadingTokenById: Ref<Map<number, boolean>> = ref(new Map())
  
  // Error states
  const tokensError = ref<string | null>(null)
  const chainsError: Ref<Map<string, string>> = ref(new Map())
  const tokenByIdError: Ref<Map<number, string>> = ref(new Map())

  // Timestamp for cache invalidation (optional)
  const lastFetchTime = ref<number | null>(null)
  const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

  // ----- Computed -----
  const hasTokens: ComputedRef<boolean> = computed(() => tokens.value.length > 0)
  
  const isCacheValid: ComputedRef<boolean> = computed(() => {
    if (!lastFetchTime.value) return false
    return Date.now() - lastFetchTime.value < CACHE_TTL
  })

  // Get token by symbol (memoized from tokens array)
  const getTokenBySymbol = computed(() => {
    return (symbol: string): Token | undefined => {
      return tokens.value.find(t => t.symbol.toLowerCase() === symbol.toLowerCase())
    }
  })

  // Get cached token by id
  const getCachedTokenById = computed(() => {
    return (id: number): Token | undefined => {
      return tokenCache.value.get(id)
    }
  })

  // Get cached chains for symbol
  const getCachedChains = computed(() => {
    return (symbol: string): Chain[] | undefined => {
      return chainCache.value.get(symbol.toLowerCase())
    }
  })

  // ----- Actions -----
  
  /**
   * Set tokens list (called from composable API)
   */
  function setTokens(newTokens: Token[]) {
    tokens.value = newTokens
    lastFetchTime.value = Date.now()
    tokensError.value = null
    
    // Update token cache with fresh data
    newTokens.forEach(token => {
      tokenCache.value.set(token.id, token)
    })
  }

  /**
   * Set single token in cache (called when fetching by ID)
   */
  function setCachedToken(token: Token) {
    tokenCache.value.set(token.id, token)
    
    // Also update in main tokens array if exists
    const idx = tokens.value.findIndex(t => t.id === token.id)
    if (idx !== -1) {
      tokens.value[idx] = token
    }
  }

  /**
   * Set chains for a specific token symbol
   */
  function setCachedChains(symbol: string, chains: Chain[]) {
    chainCache.value.set(symbol.toLowerCase(), chains)
  }

  /**
   * Set loading state for tokens
   */
  function setLoadingTokens(loading: boolean) {
    isLoadingTokens.value = loading
  }

  /**
   * Set loading state for specific chain fetch
   */
  function setLoadingChains(symbol: string, loading: boolean) {
    if (loading) {
      isLoadingChains.value.set(symbol.toLowerCase(), true)
    } else {
      isLoadingChains.value.delete(symbol.toLowerCase())
    }
  }

  /**
   * Set loading state for token by ID
   */
  function setLoadingTokenById(id: number, loading: boolean) {
    if (loading) {
      isLoadingTokenById.value.set(id, true)
    } else {
      isLoadingTokenById.value.delete(id)
    }
  }

  /**
   * Set error for tokens fetch
   */
  function setTokensError(error: string | null) {
    tokensError.value = error
  }

  /**
   * Set error for chains fetch
   */
  function setChainsError(symbol: string, error: string | null) {
    if (error) {
      chainsError.value.set(symbol.toLowerCase(), error)
    } else {
      chainsError.value.delete(symbol.toLowerCase())
    }
  }

  /**
   * Set error for token by ID fetch
   */
  function setTokenByIdError(id: number, error: string | null) {
    if (error) {
      tokenByIdError.value.set(id, error)
    } else {
      tokenByIdError.value.delete(id)
    }
  }

  /**
   * Clear all tokens and cache
   */
  function clearTokens() {
    tokens.value = []
    tokenCache.value.clear()
    chainCache.value.clear()
    lastFetchTime.value = null
    tokensError.value = null
    chainsError.value.clear()
    tokenByIdError.value.clear()
  }

  /**
   * Invalidate cache (force refetch on next call)
   */
  function invalidateCache() {
    lastFetchTime.value = null
  }

  /**
   * Check if chains are loading for a symbol
   */
  function isChainLoading(symbol: string): boolean {
    return isLoadingChains.value.get(symbol.toLowerCase()) ?? false
  }

  /**
   * Check if token by ID is loading
   */
  function isTokenByIdLoading(id: number): boolean {
    return isLoadingTokenById.value.get(id) ?? false
  }

  /**
   * Get chains error for symbol
   */
  function getChainsErrorForSymbol(symbol: string): string | null {
    return chainsError.value.get(symbol.toLowerCase()) ?? null
  }

  /**
   * Get token by ID error
   */
  function getTokenByIdErrorForId(id: number): string | null {
    return tokenByIdError.value.get(id) ?? null
  }

  return {
    // State
    tokens,
    isLoadingTokens,
    tokensError,
    lastFetchTime,
    
    // Computed
    hasTokens,
    isCacheValid,
    getTokenBySymbol,
    getCachedTokenById,
    getCachedChains,
    
    // Actions
    setTokens,
    setCachedToken,
    setCachedChains,
    setLoadingTokens,
    setLoadingChains,
    setLoadingTokenById,
    setTokensError,
    setChainsError,
    setTokenByIdError,
    clearTokens,
    invalidateCache,
    
    // Helper getters
    isChainLoading,
    isTokenByIdLoading,
    getChainsErrorForSymbol,
    getTokenByIdErrorForId,
  }
})