// stores/useBalanceStore.ts
import { defineStore } from 'pinia'
import { useBalanceApi, type BalanceItem } from '@/composables/useBalanceApi'
import { useAuthStore } from '@/stores/useAuthStore'

const CACHE_DURATION = 1000 * 60 * 5
const STORAGE_KEY = 'balance'

interface CachedBalances {
  balances: Record<string, BalanceItem>
  lastUpdated: number
}

interface BalanceState {
  balances: Record<string, BalanceItem>
  isLoadingBalances: boolean
  balancesError: string | null
  lastUpdated: number | null
}

// ✅ FIX: Initialize API instance OUTSIDE the store to prevent reactivity loops
let balanceApiInstance: ReturnType<typeof useBalanceApi> | null = null

function getBalanceApiInstance() {
  if (!balanceApiInstance) {
    balanceApiInstance = useBalanceApi()
  }
  return balanceApiInstance
}

export const useBalanceStore = defineStore('balance', {
  state: (): BalanceState => ({
    balances: {},
    isLoadingBalances: false,
    balancesError: null,
    lastUpdated: null,
  }),

  getters: {
    hasBalances: (state): boolean => Object.keys(state.balances).length > 0,

    isCacheValid: (state): boolean => {
      if (!state.lastUpdated) return false
      const now = Date.now()
      return now - state.lastUpdated < CACHE_DURATION
    },

    tokenSymbols: (state): string[] => Object.keys(state.balances),

    totalBalance: (state): number =>
      Object.values(state.balances).reduce((sum, item) => sum + (item.total || 0), 0),

    totalAvailableBalance: (state): number =>
      Object.values(state.balances).reduce((sum, item) => sum + (item.available || 0), 0),
  },

  actions: {
    __hydrateFromStorage(): void {
      if (typeof window === 'undefined') return

      const cached = localStorage.getItem(STORAGE_KEY)
      if (!cached) return

      try {
        const parsed: CachedBalances = JSON.parse(cached)
        this.balances = parsed.balances
        this.lastUpdated = parsed.lastUpdated
      } catch {
        localStorage.removeItem(STORAGE_KEY)
      }
    },

    async fetchBalances(options?: { force?: boolean }): Promise<Record<string, BalanceItem>> {
      const force = options?.force ?? false
      
      // ✅ FIX: Check cache before doing anything
      if (!force && this.isCacheValid && this.hasBalances) {
        return this.balances
      }

      // ✅ FIX: Prevent concurrent requests
      if (this.isLoadingBalances) {
        console.warn('[BalanceStore] Already loading balances, skipping duplicate request')
        return this.balances
      }

      const auth = useAuthStore()
      if (!auth.isAuthenticated) {
        const error = 'Not authenticated'
        this.balancesError = error
        throw new Error(error)
      }

      // ✅ FIX: Use singleton instance to prevent reactivity loops
      const { getBalances } = getBalanceApiInstance()

      try {
        this.isLoadingBalances = true
        this.balancesError = null

        const data = await getBalances()
        this.balances = data
        this.lastUpdated = Date.now()

        if (typeof window !== 'undefined') {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({
            balances: this.balances,
            lastUpdated: this.lastUpdated,
          }))
        }

        return data
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to fetch balances'
        this.balancesError = errorMsg
        console.error('[BalanceStore] fetchBalances error:', err)
        throw err
      } finally {
        this.isLoadingBalances = false
      }
    },

    async refreshBalances(): Promise<Record<string, BalanceItem>> {
      return this.fetchBalances({ force: true })
    },

    clearBalances(): void {
      this.balances = {}
      this.balancesError = null
      this.lastUpdated = null
      if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
    },

    invalidateCache(): void {
      this.lastUpdated = null
      if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
    },

    setLoadingBalances(loading: boolean): void {
      this.isLoadingBalances = loading
    },

    setBalancesError(error: string | null): void {
      this.balancesError = error
    },

    updateBalance(symbol: string, amountChange: number): void {
      const item = this.balances[symbol]
      if (!item) return

      const newAvailable = Math.max(0, item.available + amountChange)
      const newTotal = Math.max(0, item.total + amountChange)

      this.balances = {
        ...this.balances,
        [symbol]: {
          ...item,
          available: newAvailable,
          total: newTotal,
        },
      }
      this.lastUpdated = Date.now()
    },

    getAvailableBalance(symbol: string): number {
      return this.balances[symbol]?.available ?? 0
    },

    getLockedBalance(symbol: string): number {
      return this.balances[symbol]?.locked ?? 0
    },

    getTotalBalance(symbol: string): number {
      return this.balances[symbol]?.total ?? 0
    },

    getBalanceItem(symbol: string): BalanceItem | null {
      return this.balances[symbol] || null
    },

    hasBalance(symbol: string): boolean {
      const item = this.balances[symbol]
      return !!item && item.total > 0
    },
  },
})