// stores/useBalanceStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useBalanceApi, type BalanceItem } from '@/composables/useBalanceApi'
import { useAuthStore } from '@/stores/useAuthStore'

const CACHE_DURATION = 30000 // 30 seconds
const STORAGE_KEY = 'balance'

interface CachedBalances {
  balances: Record<string, BalanceItem>
  lastUpdated: number
}

export const useBalanceStore = defineStore('balance', () => {
  const auth = useAuthStore()
  const { getBalances } = useBalanceApi()

  const balances = ref<Record<string, BalanceItem>>({})
  const isLoadingBalances = ref(false)
  const balancesError = ref<string | null>(null)
  const lastUpdated = ref<number | null>(null)

  // === Load cache from localStorage on init ===
  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(STORAGE_KEY)
    if (cached) {
      try {
        const parsed: CachedBalances = JSON.parse(cached)
        if (Date.now() - parsed.lastUpdated < CACHE_DURATION) {
          balances.value = parsed.balances
          lastUpdated.value = parsed.lastUpdated
        }
      } catch (e) {
        console.warn('[BalanceStore] Failed to parse cache:', e)
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }

  // === Watch for changes and persist ===
  watch(
    [balances, lastUpdated],
    ([bals, time]) => {
      if (!time) return
      const data: CachedBalances = { balances: bals, lastUpdated: time }
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
      }
    },
    { deep: true }
  )

  const hasBalances = computed(() => Object.keys(balances.value).length > 0)

  const isCacheValid = computed(() => {
    if (!lastUpdated.value) return false
    return Date.now() - lastUpdated.value < CACHE_DURATION
  })

  const tokenSymbols = computed(() => Object.keys(balances.value))

  const totalBalance = computed(() => {
    return Object.values(balances.value).reduce(
      (sum, item) => sum + (item.total || 0),
      0
    )
  })

  const totalAvailableBalance = computed(() => {
    return Object.values(balances.value).reduce(
      (sum, item) => sum + (item.available || 0),
      0
    )
  })

  function getAvailableBalance(symbol: string): number {
    return balances.value[symbol]?.available ?? 0
  }

  function getLockedBalance(symbol: string): number {
    return balances.value[symbol]?.locked ?? 0
  }

  function getTotalBalance(symbol: string): number {
    return balances.value[symbol]?.total ?? 0
  }

  function getBalanceItem(symbol: string): BalanceItem | null {
    return balances.value[symbol] || null
  }

  function hasBalance(symbol: string): boolean {
    const item = balances.value[symbol]
    return !!item && item.total > 0
  }

  async function fetchBalances(options?: { force?: boolean }): Promise<Record<string, BalanceItem>> {
    const force = options?.force ?? false
    if (!force && isCacheValid.value && hasBalances.value) return balances.value

    if (!auth.isAuthenticated) {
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

  async function refreshBalances(): Promise<Record<string, BalanceItem>> {
    return fetchBalances({ force: true })
  }

  function clearBalances() {
    balances.value = {}
    balancesError.value = null
    lastUpdated.value = null
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  function invalidateCache() {
    lastUpdated.value = null
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  function setLoadingBalances(loading: boolean) {
    isLoadingBalances.value = loading
  }

  function setBalancesError(error: string | null) {
    balancesError.value = error
  }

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
    lastUpdated.value = Date.now()
  }

  return {
    balances,
    isLoadingBalances,
    balancesError,
    totalAvailableBalance,
    lastUpdated,
    hasBalances,
    isCacheValid,
    tokenSymbols,
    totalBalance,
    getAvailableBalance,
    getLockedBalance,
    getTotalBalance,
    getBalanceItem,
    hasBalance,
    fetchBalances,
    refreshBalances,
    clearBalances,
    invalidateCache,
    setLoadingBalances,
    setBalancesError,
    updateBalance,
  }
})
