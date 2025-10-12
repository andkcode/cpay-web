// stores/useWithdrawalStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/** Token balance and metadata */
export interface Token {
  symbol: string
  available: number
  locked: number
  icon: string
  imageBase64?: string
  imageType?: string
  withdrawalFee: number
  minWithdrawal: number
  decimals: number
}

/** Chain info for withdrawals */
export interface Chain {
  name: string
  symbol: string
  confirmations?: number
  isActive?: boolean
  withdrawalFee?: number
}

/** Withdrawal request payload */
export interface WithdrawalRequest {
  tokenSymbol: string
  chainName: string
  amount: string
  toAddress: string
}

/** Withdrawal response */
export interface WithdrawalResult {
  id?: string
  status: 'success' | 'error' | 'pending'
  message?: string
  txHash?: string
}

/**
 * Withdrawal Store - управляет балансами токенов, chains и withdrawal состоянием
 * 
 * @features
 * - Реактивное хранение балансов и chains
 * - Кэширование chains по токенам
 * - Оптимистичные обновления баланса при withdrawal
 * - Автоматическая синхронизация при авторизации
 * - SSR-safe (все данные client-only)
 */
export const useWithdrawalStore = defineStore('withdrawal', () => {
  // === State ===
  const tokens = ref<Token[]>([])
  const chainsCache = ref<Map<string, Chain[]>>(new Map())
  
  // Loading states
  const isLoadingTokens = ref(false)
  const isLoadingChains = ref(false)
  const isProcessingWithdrawal = ref(false)
  
  // Errors
  const tokensError = ref<string | null>(null)
  const chainsError = ref<string | null>(null)
  const withdrawalError = ref<string | null>(null)
  
  // Metadata
  const lastFetchedAt = ref<number | null>(null)
  const isCacheValid = ref(false)

  // === Computed ===
  
  /** Total available balance across all tokens (for display) */
  const totalAvailableBalance = computed(() => {
    return tokens.value.reduce((sum, token) => sum + token.available, 0)
  })

  /** Check if tokens data is fresh (< 30 seconds old) */
  const isDataFresh = computed(() => {
    if (!lastFetchedAt.value) return false
    return Date.now() - lastFetchedAt.value < 30_000
  })

  /** Get token by symbol (memoized lookup) */
  const getTokenBySymbol = computed(() => {
    return (symbol: string): Token | undefined => {
      return tokens.value.find(t => t.symbol.toLowerCase() === symbol.toLowerCase())
    }
  })

  /** Check if any operation is in progress */
  const isBusy = computed(() => {
    return isLoadingTokens.value || isLoadingChains.value || isProcessingWithdrawal.value
  })

  // === Actions ===

  /**
   * Set tokens (from API response)
   * Validates and normalizes data
   */
  function setTokens(newTokens: Token[]) {
    if (!Array.isArray(newTokens)) {
      console.warn('[WithdrawalStore] Invalid tokens data:', newTokens)
      return
    }
    
    tokens.value = newTokens.map(t => ({
      ...t,
      available: Number(t.available) || 0,
      locked: Number(t.locked) || 0,
      withdrawalFee: Number(t.withdrawalFee) || 0,
      minWithdrawal: Number(t.minWithdrawal) || 0,
      decimals: Number(t.decimals) || 8,
    }))
    
    lastFetchedAt.value = Date.now()
    isCacheValid.value = true
    tokensError.value = null
  }

  /**
   * Set chains for specific token (cache)
   */
  function setChains(symbol: string, chains: Chain[]) {
    if (!Array.isArray(chains)) {
      console.warn('[WithdrawalStore] Invalid chains data:', chains)
      return
    }
    
    chainsCache.value.set(symbol.toLowerCase(), chains)
    chainsError.value = null
  }

  /**
   * Get cached chains for token
   */
  function getCachedChains(symbol: string): Chain[] | undefined {
    return chainsCache.value.get(symbol.toLowerCase())
  }

  /**
   * Clear all chains cache
   */
  function clearChainsCache() {
    chainsCache.value.clear()
  }

  /**
   * Update token balance optimistically (before server confirms)
   * Used after withdrawal to instantly reflect changes in UI
   */
  function updateTokenBalance(symbol: string, amountChange: number) {
    const token = tokens.value.find(t => t.symbol.toLowerCase() === symbol.toLowerCase())
    if (!token) return

    // Optimistic update: reduce available, increase locked
    token.available = Math.max(0, token.available + amountChange)
    token.locked = Math.max(0, token.locked - amountChange)
  }

  /**
   * Mark tokens loading state
   */
  function setTokensLoading(loading: boolean) {
    isLoadingTokens.value = loading
    if (loading) tokensError.value = null
  }

  /**
   * Mark chains loading state
   */
  function setChainsLoading(loading: boolean) {
    isLoadingChains.value = loading
    if (loading) chainsError.value = null
  }

  /**
   * Mark withdrawal processing state
   */
  function setWithdrawalProcessing(processing: boolean) {
    isProcessingWithdrawal.value = processing
    if (processing) withdrawalError.value = null
  }

  /**
   * Set error for tokens
   */
  function setTokensError(error: string) {
    tokensError.value = error
    isCacheValid.value = false
  }

  /**
   * Set error for chains
   */
  function setChainsError(error: string) {
    chainsError.value = error
  }

  /**
   * Set error for withdrawal
   */
  function setWithdrawalError(error: string) {
    withdrawalError.value = error
  }

  /**
   * Clear all errors
   */
  function clearErrors() {
    tokensError.value = null
    chainsError.value = null
    withdrawalError.value = null
  }

  /**
   * Reset entire store (on logout)
   */
  function $reset() {
    tokens.value = []
    chainsCache.value.clear()
    isLoadingTokens.value = false
    isLoadingChains.value = false
    isProcessingWithdrawal.value = false
    tokensError.value = null
    chainsError.value = null
    withdrawalError.value = null
    lastFetchedAt.value = null
    isCacheValid.value = false
  }

  return {
    // State
    tokens,
    chainsCache,
    isLoadingTokens,
    isLoadingChains,
    isProcessingWithdrawal,
    tokensError,
    chainsError,
    withdrawalError,
    lastFetchedAt,
    isCacheValid,

    // Computed
    totalAvailableBalance,
    isDataFresh,
    getTokenBySymbol,
    isBusy,

    // Actions
    setTokens,
    setChains,
    getCachedChains,
    clearChainsCache,
    updateTokenBalance,
    setTokensLoading,
    setChainsLoading,
    setWithdrawalProcessing,
    setTokensError,
    setChainsError,
    setWithdrawalError,
    clearErrors,
    $reset,
  }
})