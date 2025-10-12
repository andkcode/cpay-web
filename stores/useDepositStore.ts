// stores/useDepositStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/** --- Types --- */
export interface Token {
  symbol: string
  name: string
  decimals?: number
  iconUrl?: string
  [key: string]: any
}

export interface Chain {
  chainName: string
  networkId?: string
  explorerUrl?: string
  confirmations?: number
  [key: string]: any
}

export interface DepositAddress {
  address: string
  chainName: string
  memo?: string
  tag?: string
}

export interface DepositWithQr {
  address: string
  qrDataUrl: string | null
  chainName: string
  tokenSymbol: string
}

interface CacheEntry<T> {
  data: T
  timestamp: number
}

/**
 * useDepositStore - Pinia store для управления депозитами
 * 
 * Особенности:
 * - Кэширование токенов и chains (TTL: 5 минут)
 * - Реактивное состояние (loading, error)
 * - Мемоизация запросов
 * - Автоматическая инвалидация при logout
 * - SSR-friendly (все данные - client-only)
 */
export const useDepositStore = defineStore('deposit', () => {
  // ===== State =====
  const tokens = ref<Token[]>([])
  const chainsCache = ref<Map<string, CacheEntry<Chain[]>>>(new Map())
  const depositAddressCache = ref<Map<string, CacheEntry<DepositAddress>>>(new Map())
  const qrCache = ref<Map<string, CacheEntry<string>>>(new Map())

  // Loading states
  const loadingTokens = ref(false)
  const loadingChains = ref<Set<string>>(new Set())
  const loadingDeposit = ref<Set<string>>(new Set())

  // Errors
  const tokensError = ref<Error | null>(null)
  const chainsError = ref<Map<string, Error>>(new Map())
  const depositError = ref<Map<string, Error>>(new Map())

  // Cache TTL (5 minutes)
  const CACHE_TTL = 5 * 60 * 1000
  const lastTokensFetch = ref<number>(0)

  // ===== Computed =====
  const hasTokens = computed(() => tokens.value.length > 0)
  
  const isLoadingAny = computed(() => 
    loadingTokens.value || 
    loadingChains.value.size > 0 || 
    loadingDeposit.value.size > 0
  )

  // ===== Cache Helpers =====
  function isCacheValid<T>(entry: CacheEntry<T> | undefined): boolean {
    if (!entry) return false
    return Date.now() - entry.timestamp < CACHE_TTL
  }

  function createCacheEntry<T>(data: T): CacheEntry<T> {
    return { data, timestamp: Date.now() }
  }

  function generateCacheKey(...parts: string[]): string {
    return parts.join(':').toLowerCase()
  }

  // ===== Tokens Management =====
  function setTokens(newTokens: Token[]) {
    tokens.value = newTokens
    lastTokensFetch.value = Date.now()
    tokensError.value = null
  }

  function shouldRefetchTokens(): boolean {
    return Date.now() - lastTokensFetch.value > CACHE_TTL
  }

  // ===== Chains Cache =====
  function getCachedChains(symbol: string): Chain[] | null {
    const key = generateCacheKey(symbol)
    const entry = chainsCache.value.get(key)
    return isCacheValid(entry) ? entry!.data : null
  }

  function setCachedChains(symbol: string, chains: Chain[]) {
    const key = generateCacheKey(symbol)
    chainsCache.value.set(key, createCacheEntry(chains))
    chainsError.value.delete(key)
  }

  function setChainError(symbol: string, error: Error) {
    const key = generateCacheKey(symbol)
    chainsError.value.set(key, error)
  }

  // ===== Deposit Address Cache =====
  function getCachedDepositAddress(chainName: string): DepositAddress | null {
    const key = generateCacheKey(chainName)
    const entry = depositAddressCache.value.get(key)
    return isCacheValid(entry) ? entry!.data : null
  }

  function setCachedDepositAddress(chainName: string, address: DepositAddress) {
    const key = generateCacheKey(chainName)
    depositAddressCache.value.set(key, createCacheEntry(address))
    depositError.value.delete(key)
  }

  function setDepositError(chainName: string, error: Error) {
    const key = generateCacheKey(chainName)
    depositError.value.set(key, error)
  }

  // ===== QR Cache =====
  function getCachedQr(chainName: string, tokenSymbol: string, address: string): string | null {
    const key = generateCacheKey(chainName, tokenSymbol, address)
    const entry = qrCache.value.get(key)
    return isCacheValid(entry) ? entry!.data : null
  }

  function setCachedQr(chainName: string, tokenSymbol: string, address: string, qrDataUrl: string) {
    const key = generateCacheKey(chainName, tokenSymbol, address)
    qrCache.value.set(key, createCacheEntry(qrDataUrl))
  }

  // ===== Loading States =====
  function setLoadingChains(symbol: string, loading: boolean) {
    if (loading) {
      loadingChains.value.add(symbol)
    } else {
      loadingChains.value.delete(symbol)
    }
  }

  function setLoadingDeposit(chainName: string, loading: boolean) {
    if (loading) {
      loadingDeposit.value.add(chainName)
    } else {
      loadingDeposit.value.delete(chainName)
    }
  }

  function isLoadingChains(symbol: string): boolean {
    return loadingChains.value.has(symbol)
  }

  function isLoadingDeposit(chainName: string): boolean {
    return loadingDeposit.value.has(chainName)
  }

  // ===== Cache Invalidation =====
  function invalidateAll() {
    tokens.value = []
    chainsCache.value.clear()
    depositAddressCache.value.clear()
    qrCache.value.clear()
    lastTokensFetch.value = 0
    
    // Clear errors
    tokensError.value = null
    chainsError.value.clear()
    depositError.value.clear()
    
    // Clear loading states
    loadingTokens.value = false
    loadingChains.value.clear()
    loadingDeposit.value.clear()
  }

  function invalidateTokens() {
    tokens.value = []
    lastTokensFetch.value = 0
    tokensError.value = null
  }

  function invalidateChains(symbol?: string) {
    if (symbol) {
      const key = generateCacheKey(symbol)
      chainsCache.value.delete(key)
      chainsError.value.delete(key)
    } else {
      chainsCache.value.clear()
      chainsError.value.clear()
    }
  }

  function invalidateDeposits(chainName?: string) {
    if (chainName) {
      const key = generateCacheKey(chainName)
      depositAddressCache.value.delete(key)
      depositError.value.delete(key)
    } else {
      depositAddressCache.value.clear()
      depositError.value.clear()
    }
  }

  function invalidateQrCodes() {
    qrCache.value.clear()
  }

  // ===== Error Getters =====
  function getChainError(symbol: string): Error | null {
    const key = generateCacheKey(symbol)
    return chainsError.value.get(key) || null
  }

  function getDepositError(chainName: string): Error | null {
    const key = generateCacheKey(chainName)
    return depositError.value.get(key) || null
  }

  return {
    // State
    tokens,
    loadingTokens,
    tokensError,
    isLoadingAny,
    hasTokens,

    // Tokens
    setTokens,
    shouldRefetchTokens,
    invalidateTokens,

    // Chains
    getCachedChains,
    setCachedChains,
    setChainError,
    getChainError,
    setLoadingChains,
    isLoadingChains,
    invalidateChains,

    // Deposits
    getCachedDepositAddress,
    setCachedDepositAddress,
    setDepositError,
    getDepositError,
    setLoadingDeposit,
    isLoadingDeposit,
    invalidateDeposits,

    // QR Codes
    getCachedQr,
    setCachedQr,
    invalidateQrCodes,

    // Global
    invalidateAll,
  }
})