// stores/useDepositStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import { useDepositApi } from '@/composables/useDepositApi'
import { useAuthStore } from '@/stores/useAuthStore'
import type { Token, Chain } from '@/stores/useTokenStore'

/**
 * ====== Types ======
 */
export interface DepositWithQr {
  address: string
  qrDataUrl: string | null
}

interface LoadingState {
  tokens: boolean
  chains: Record<string, boolean>
  address: Record<string, boolean>
  qr: Record<string, boolean>
}

interface ErrorState {
  tokens: string | null
  chains: Record<string, string | null>
  address: Record<string, string | null>
  qr: Record<string, string | null>
}

/**
 * ====== Store ======
 * Single source of truth for deposit-related data
 * Integrates with useDepositApi for HTTP calls
 */
export const useDepositStore = defineStore('deposit', () => {
  const authStore = useAuthStore()
  const api = useDepositApi()

  // ----- State -----
  const tokens: Ref<Token[]> = ref([])
  const chainsMap: Ref<Record<string, Chain[]>> = ref({})
  const depositAddressMap: Ref<Record<string, string>> = ref({})
  const qrMap: Ref<Record<string, string | null>> = ref({})

  // Loading states
  const loading = ref<LoadingState>({
    tokens: false,
    chains: {},
    address: {},
    qr: {},
  })

  // Error states
  const error = ref<ErrorState>({
    tokens: null,
    chains: {},
    address: {},
    qr: {},
  })

  // Cache timestamps for TTL management
  const lastFetch = ref({
    tokens: null as number | null,
    chains: {} as Record<string, number>,
  })

  const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

  // Inflight request deduplication
  const inflight = {
    tokens: null as Promise<Token[]> | null,
    chains: new Map<string, Promise<Chain[]>>(),
    address: new Map<string, Promise<string>>(),
    qr: new Map<string, Promise<string | null>>(),
  }

  // ----- Computed -----
  const hasTokens: ComputedRef<boolean> = computed(() => tokens.value.length > 0)
  
  const isTokensCacheValid: ComputedRef<boolean> = computed(() => {
    if (!lastFetch.value.tokens) return false
    return Date.now() - lastFetch.value.tokens < CACHE_TTL
  })

  const isAuthenticated: ComputedRef<boolean> = computed(() => authStore.isAuthenticated)

  // ----- Actions -----

  /**
   * Fetch all tokens (with caching)
   */
  async function fetchTokens(force = false): Promise<Token[]> {
    // Return cache if valid and not forcing
    if (!force && isTokensCacheValid.value && hasTokens.value) {
      return tokens.value
    }

    // Deduplicate concurrent requests
    if (inflight.tokens && !force) {
      return inflight.tokens
    }

    loading.value.tokens = true
    error.value.tokens = null

    const promise = (async () => {
      try {
        const data = await api.getAllTokens()
        tokens.value = data
        lastFetch.value.tokens = Date.now()
        return data
      } catch (err: any) {
        const errMsg = err?.message || 'Failed to fetch tokens'
        error.value.tokens = errMsg
        throw new Error(errMsg)
      } finally {
        loading.value.tokens = false
        inflight.tokens = null
      }
    })()

    inflight.tokens = promise
    return promise
  }

  /**
   * Fetch chains for a specific token (with caching)
   */
  async function fetchChainsForToken(symbol: string, force = false): Promise<Chain[]> {
    if (!symbol) {
      throw new Error('Token symbol is required')
    }

    const key = symbol.toUpperCase()

    // Return cache if exists and not forcing
    if (!force && chainsMap.value[key]) {
      return chainsMap.value[key]
    }

    // Deduplicate concurrent requests
    if (inflight.chains.has(key) && !force) {
      return inflight.chains.get(key)!
    }

    loading.value.chains[key] = true
    error.value.chains[key] = null

    const promise = (async () => {
      try {
        const data = await api.getChainsForToken(symbol)
        chainsMap.value[key] = data
        lastFetch.value.chains[key] = Date.now()
        return data
      } catch (err: any) {
        const errMsg = err?.message || `Failed to fetch chains for ${symbol}`
        error.value.chains[key] = errMsg
        throw new Error(errMsg)
      } finally {
        loading.value.chains[key] = false
        inflight.chains.delete(key)
      }
    })()

    inflight.chains.set(key, promise)
    return promise
  }

  /**
   * Fetch deposit address for a chain (with caching)
   */
  async function fetchDepositAddress(chainName: string, force = false): Promise<string> {
    if (!chainName) {
      throw new Error('Chain name is required')
    }

    const key = chainName

    // Return cache if exists and not forcing
    if (!force && depositAddressMap.value[key]) {
      return depositAddressMap.value[key]
    }

    // Deduplicate concurrent requests
    if (inflight.address.has(key) && !force) {
      return inflight.address.get(key)!
    }

    loading.value.address[key] = true
    error.value.address[key] = null

    const promise = (async () => {
      try {
        const address = await api.getDepositAddress(chainName)
        depositAddressMap.value[key] = address
        return address
      } catch (err: any) {
        const errMsg = err?.message || 'Failed to fetch deposit address'
        error.value.address[key] = errMsg
        throw new Error(errMsg)
      } finally {
        loading.value.address[key] = false
        inflight.address.delete(key)
      }
    })()

    inflight.address.set(key, promise)
    return promise
  }

  /**
   * Fetch QR code for deposit (with caching)
   */
  async function fetchDepositQr(
    chainName: string,
    tokenSymbol: string,
    address: string,
    force = false
  ): Promise<string | null> {
    if (!chainName || !tokenSymbol || !address) {
      return null
    }

    const key = `${chainName}|${tokenSymbol}|${address}`

    // Return cache if exists and not forcing
    if (!force && qrMap.value[key]) {
      return qrMap.value[key]
    }

    // Deduplicate concurrent requests
    if (inflight.qr.has(key) && !force) {
      return inflight.qr.get(key)!
    }

    loading.value.qr[key] = true
    error.value.qr[key] = null

    const promise = (async () => {
      try {
        const dataUrl = await api.getDepositQr(chainName, tokenSymbol, address)
        qrMap.value[key] = dataUrl
        return dataUrl
      } catch (err: any) {
        const errMsg = err?.message || 'Failed to fetch QR code'
        error.value.qr[key] = errMsg
        return null // Don't throw for QR failures
      } finally {
        loading.value.qr[key] = false
        inflight.qr.delete(key)
      }
    })()

    inflight.qr.set(key, promise)
    return promise
  }

  /**
   * Convenience: Get deposit address + QR in one call
   */
  async function getDepositWithQr(
    chainName: string,
    tokenSymbol: string,
    force = false
  ): Promise<DepositWithQr> {
    const address = await fetchDepositAddress(chainName, force)
    const qrDataUrl = await fetchDepositQr(chainName, tokenSymbol, address, force)
    
    return { address, qrDataUrl }
  }

  /**
   * Clear all cached data
   */
  function clearAll() {
    tokens.value = []
    chainsMap.value = {}
    depositAddressMap.value = {}
    qrMap.value = {}
    
    error.value = {
      tokens: null,
      chains: {},
      address: {},
      qr: {},
    }
    
    loading.value = {
      tokens: false,
      chains: {},
      address: {},
      qr: {},
    }
    
    lastFetch.value = {
      tokens: null,
      chains: {},
    }
    
    inflight.tokens = null
    inflight.chains.clear()
    inflight.address.clear()
    inflight.qr.clear()
  }

  /**
   * Invalidate cache (force refetch on next call)
   */
  function invalidateCache() {
    lastFetch.value.tokens = null
    lastFetch.value.chains = {}
  }

  // ----- Watchers -----
  
  // Clear cache on logout
  watch(
    () => authStore.isAuthenticated,
    (isAuth, wasAuth) => {
      if (!isAuth && wasAuth) {
        clearAll()
      }
    }
  )

  // ----- Getters -----

  /**
   * Get token by symbol (from cached tokens)
   */
  function getTokenBySymbol(symbol: string): Token | undefined {
    return tokens.value.find(t => t.symbol.toLowerCase() === symbol.toLowerCase())
  }

  /**
   * Get cached chains for a token
   */
  function getCachedChains(symbol: string): Chain[] | undefined {
    return chainsMap.value[symbol.toUpperCase()]
  }

  /**
   * Get cached deposit address for a chain
   */
  function getCachedDepositAddress(chainName: string): string | undefined {
    return depositAddressMap.value[chainName]
  }

  /**
   * Check if chains are loading for a token
   */
  function isChainsLoading(symbol: string): boolean {
    return loading.value.chains[symbol.toUpperCase()] ?? false
  }

  /**
   * Check if address is loading for a chain
   */
  function isAddressLoading(chainName: string): boolean {
    return loading.value.address[chainName] ?? false
  }

  return {
    // State
    tokens,
    chainsMap,
    depositAddressMap,
    qrMap,
    loading,
    error,
    
    // Computed
    hasTokens,
    isTokensCacheValid,
    isAuthenticated,
    
    // Actions
    fetchTokens,
    fetchChainsForToken,
    fetchDepositAddress,
    fetchDepositQr,
    getDepositWithQr,
    clearAll,
    invalidateCache,
    
    // Getters
    getTokenBySymbol,
    getCachedChains,
    getCachedDepositAddress,
    isChainsLoading,
    isAddressLoading,
  }
})