// stores/useBalanceStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useBalanceApi, type BalanceItem } from '@/composables/useBalanceApi'
import { useAuthStore } from '@/stores/useAuthStore'

const CACHE_DURATION = 30000 // 30 seconds

/**
 * useBalanceStore - Pinia store для управления балансами
 * 
 * Особенности:
 * - Реактивное кеширование с TTL
 * - Автоматическая очистка при logout
 * - Интеграция с useBalanceApi
 * - Оптимизированные getters для конкретных токенов
 * 
 * @example
 * ```ts
 * const balanceStore = useBalanceStore()
 * await balanceStore.fetchBalances()
 * const usdtBalance = balanceStore.getAvailableBalance('USDT')
 * ```
 */
export const useBalanceStore = defineStore('balance', () => {
  const auth = useAuthStore()
  const { getBalances } = useBalanceApi()

  // ===== State =====
  const balances = ref<Record<string, BalanceItem>>({})
  const isLoadingBalances = ref(false)
  const balancesError = ref<string | null>(null)
  const lastUpdated = ref<number | null>(null)

  // ===== Computed =====
  const hasBalances = computed(() => Object.keys(balances.value).length > 0)
  
  const isCacheValid = computed(() => {
    if (!lastUpdated.value) return false
    return Date.now() - lastUpdated.value < CACHE_DURATION
  })

  /**
   * Get list of all token symbols with balances
   */
  const tokenSymbols = computed(() => Object.keys(balances.value))

  /**
   * Get total portfolio value (if prices are available)
   * Note: Requires prices to be passed or calculated externally
   */
  const totalBalance = computed(() => {
    return Object.values(balances.value).reduce(
      (sum, item) => sum + (item.total || 0),
      0
    )
  })

  // ===== Getters =====

  /**
   * Get available balance for specific token symbol
   */
  function getAvailableBalance(symbol: string): number {
    return balances.value[symbol]?.available ?? 0
  }

  /**
   * Get locked balance for specific token symbol
   */
  function getLockedBalance(symbol: string): number {
    return balances.value[symbol]?.locked ?? 0
  }

  /**
   * Get total balance for specific token symbol
   */
  function getTotalBalance(symbol: string): number {
    return balances.value[symbol]?.total ?? 0
  }

  /**
   * Get full balance item for token
   */
  function getBalanceItem(symbol: string): BalanceItem | null {
    return balances.value[symbol] || null
  }

  /**
   * Check if token has any balance
   */
  function hasBalance(symbol: string): boolean {
    const item = balances.value[symbol]
    return !!item && (item.total > 0)
  }

  // ===== Actions =====

  /**
   * Fetch balances from API
   * Uses cache if valid and not forced
   */
  async function fetchBalances(options?: { force?: boolean }): Promise<Record<string, BalanceItem>> {
    const force = options?.force ?? false

    // Return cached if valid and not forcing refresh
    if (!force && isCacheValid.value && hasBalances.value) {
      return balances.value
    }

    // Check auth
    if (!auth.isAuthenticated) {
      console.log(auth.isAuthenticated)
      const error = 'Not authenticated'
      balancesError.value = error
      throw new Error(error)
    }

    try {
      isLoadingBalances.value = true
      balancesError.value = null

      const data = await getBalances()
      balances.value = data
      lastUpdated.value = Date.now()

      return data
    } catch (err: any) {
      const errorMsg = err?.message || 'Failed to fetch balances'
      balancesError.value = errorMsg
      console.error('[BalanceStore] fetchBalances error:', err)
      throw err
    } finally {
      isLoadingBalances.value = false
    }
  }

  /**
   * Refresh balances (force fetch)
   */
  async function refreshBalances(): Promise<Record<string, BalanceItem>> {
    return fetchBalances({ force: true })
  }

  /**
   * Clear balance data (useful on logout)
   */
  function clearBalances() {
    balances.value = {}
    balancesError.value = null
    lastUpdated.value = null
  }

  /**
   * Invalidate cache (force refetch on next call)
   */
  function invalidateCache() {
    lastUpdated.value = null
  }

  /**
   * Set loading state
   */
  function setLoadingBalances(loading: boolean) {
    isLoadingBalances.value = loading
  }

  /**
   * Set error state
   */
  function setBalancesError(error: string | null) {
    balancesError.value = error
  }

  /**
   * Optimistic balance update (e.g., after withdrawal)
   * @param symbol - Token symbol
   * @param amountChange - Amount to add/subtract (negative for withdrawal)
   */
  function updateBalance(symbol: string, amountChange: number) {
    const item = balances.value[symbol]
    if (!item) return

    const newAvailable = Math.max(0, item.available + amountChange)
    const newTotal = Math.max(0, item.total + amountChange)

    balances.value[symbol] = {
      ...item,
      available: newAvailable,
      total: newTotal,
    }
  }

  return {
    // State
    balances,
    isLoadingBalances,
    balancesError,
    lastUpdated,

    // Computed
    hasBalances,
    isCacheValid,
    tokenSymbols,
    totalBalance,

    // Getters
    getAvailableBalance,
    getLockedBalance,
    getTotalBalance,
    getBalanceItem,
    hasBalance,

    // Actions
    fetchBalances,
    refreshBalances,
    clearBalances,
    invalidateCache,
    setLoadingBalances,
    setBalancesError,
    updateBalance,
  }
})