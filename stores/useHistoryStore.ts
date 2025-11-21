// stores/useHistoryStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/useAuthStore'
import { useHistoryApi, type TransactionUI } from '@/composables/useHistoryApi'
import type { Invoice } from '~/types/invoice'

const CACHE_TTL = 1000 * 60 * 60 * 24
const STORAGE_KEY = 'transactions'

export interface DepositItem {
  id: number
  chain: string
  token: string
  amount: string
  status: string
  createdAt: string
  updatedAt?: string
}

/**
 * Note: Withdrawal, Check, Invoice types are intentionally not redefined here
 * because they should remain the same as in the original codebase.
 */

interface CachedHistory {
  deposits: DepositItem[]
  withdrawals: Withdrawal[]
  checks: Check[]
  invoices: Invoice[]
  transactions: TransactionUI[]
  lastFetched: number
}

/**
 * Enterprise-ready Pinia store for history.
 * Structure: state / getters / actions are explicit and well-typed.
 */
export const useHistoryStore = defineStore('history', {
  state: () => ({
    deposits: [] as DepositItem[],
    withdrawals: [] as Withdrawal[],
    checks: [] as Check[],
    invoices: [] as Invoice[],
    transactions: [] as TransactionUI[],
    isLoading: false as boolean,
    historyError: null as string | null,
    lastFetched: null as number | null,
  }),
  getters: {
    hasHistory: (state) =>
      state.deposits.length > 0 ||
      state.withdrawals.length > 0 ||
      state.checks.length > 0 ||
      state.invoices.length > 0,
    hasTransactions: (state) => state.transactions.length > 0,
    hasError: (state) => !!state.historyError,
    isCacheValid: (state) => state.lastFetched !== null && Date.now() - state.lastFetched < CACHE_TTL,
    groupedTransactions: (state) => {
      // delegate grouping to composable's pure helper via dynamic import to keep separation
      // but fallback to simple grouping if composable unavailable (defensive)
      try {
        const api = useHistoryApi()
        return api.groupByDate(state.transactions)
      } catch {
        // fallback: quick grouping (less feature-rich)
        const groups: Record<string, TransactionUI[]> = {}
        state.transactions.forEach((tx) => {
          const dateObj = new Date(tx.date)
          const dateKey = dateObj.toLocaleDateString()
          if (!groups[dateKey]) groups[dateKey] = []
          groups[dateKey].push(tx)
        })
        return Object.entries(groups).map(([date, items]) => ({ date, displayDate: date, items }))
      }
    },
  },
  actions: {
    // initialize store with cache from localStorage (run once when first imported)
    initializeFromStorage() {
      if (typeof window === 'undefined') return
      try {
        const cached = localStorage.getItem(STORAGE_KEY)
        if (!cached) return
        const parsed: CachedHistory = JSON.parse(cached)
        if (Date.now() - parsed.lastFetched < CACHE_TTL) {
          this.deposits = parsed.deposits
          this.withdrawals = parsed.withdrawals
          this.checks = parsed.checks ?? []
          this.invoices = parsed.invoices ?? []
          this.transactions = parsed.transactions
          this.lastFetched = parsed.lastFetched
        } else {
          localStorage.removeItem(STORAGE_KEY)
        }
      } catch (err) {
        console.warn('[HistoryStore] Invalid cache data:', err)
        localStorage.removeItem(STORAGE_KEY)
      }
    },

    persistToStorage() {
      if (typeof window === 'undefined' || !this.lastFetched) return
      const cacheData: CachedHistory = {
        deposits: this.deposits,
        withdrawals: this.withdrawals,
        checks: this.checks,
        invoices: this.invoices,
        transactions: this.transactions,
        lastFetched: this.lastFetched,
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cacheData))
      } catch (err) {
        console.warn('[HistoryStore] Failed to persist cache:', err)
      }
    },

    assertAuth() {
      const auth = useAuthStore()
      if (!auth.isAuthenticated) throw new Error('Not authenticated')
    },

    // Generic fetch wrapper used by actions to centralize loading & error handling
    async handleFetch<T>(fetchFn: () => Promise<T>, assignFn?: (d: T) => void): Promise<T> {
      this.assertAuth()
      this.isLoading = true
      this.historyError = null
      try {
        const data = await fetchFn()
        if (assignFn) assignFn(data)
        this.lastFetched = Date.now()
        this.persistToStorage()
        return data
      } catch (err: unknown) {
        const e = err instanceof Error ? err : new Error(String(err))
        console.error('[HistoryStore] Fetch failed:', e)
        this.historyError = e.message
        throw e
      } finally {
        this.isLoading = false
      }
    },

    async fetchUserDeposits(options?: { status?: string; token?: string; force?: boolean }) {
      const { status, token, force = false } = options ?? {}
      if (!force && this.isCacheValid && this.deposits.length > 0) return this.deposits
      const api = useHistoryApi()
      return this.handleFetch(() => api.getUserDeposits(status, token), (data) => (this.deposits = data))
    },

    async fetchUserWithdrawals(options?: { status?: string; token?: string; force?: boolean }) {
      const { status, token, force = false } = options ?? {}
      if (!force && this.isCacheValid && this.withdrawals.length > 0) return this.withdrawals
      const api = useHistoryApi()
      return this.handleFetch(() => api.getUserWithdrawals(status, token), (data) => (this.withdrawals = data))
    },

    async fetchDepositById(id: number) {
      const api = useHistoryApi()
      // Using dedicated loader for single-item fetch keeps main loader accurate
      return this.handleFetch(() => (api as any).getDepositById ? (api as any).getDepositById(id) : Promise.reject(new Error('Not implemented')))
    },

    async fetchWithdrawalById(id: number) {
      const api = useHistoryApi()
      return this.handleFetch(() => (api as any).getWithdrawalById ? (api as any).getWithdrawalById(id) : Promise.reject(new Error('Not implemented')))
    },

    async fetchUserChecks(options?: { status?: string; token?: string; force?: boolean }) {
      const { status, token, force = false } = options ?? {}
      if (!force && this.isCacheValid && this.checks.length > 0) return this.checks
      const api = useHistoryApi()
      return this.handleFetch(() => api.getUserChecks(status, token), (data) => (this.checks = data))
    },

    async fetchUserInvoices(options?: { status?: string; token?: string; force?: boolean }) {
      const { status, token, force = false } = options ?? {}
      if (!force && this.isCacheValid && this.invoices.length > 0) return this.invoices
      const api = useHistoryApi()
      return this.handleFetch(() => api.getUserInvoices(status, token), (data) => (this.invoices = data))
    },

    async fetchTokenTransactions(tokenId: number, options?: { force?: boolean }) {
      const api = useHistoryApi()
      try {
        const data = await this.handleFetch(() => api.fetchTokenTransactions(tokenId, options))
        this.transactions = data
        return data
      } catch (err) {
        console.error('Error fetching token transactions:', err)
        this.historyError = 'Failed to load transactions'
        // ensure consistent state
        this.isLoading = false
        return [] as TransactionUI[]
      }
    },

    async fetchTransactionDetails(
      id: number | string,
      type: 'deposit' | 'withdrawal' | 'invoice' | 'check',
      options?: { force?: boolean }
    ) {
      const api = useHistoryApi()

      try {
        const detail = await this.handleFetch(() => api.getTransactionDetails(id, type, options))

        if (detail) {
          // Normalize ID type for reliable comparison
          const normalizedId = String(detail.id)

          // Find existing transaction by ID + type
          const index = this.transactions.findIndex(
            (t) => String(t.id) === normalizedId && t.type === type
          )

          if (index >= 0) {
            // Update the existing transaction in place
            this.transactions.splice(index, 1, detail)
          } else {
            // Add new transaction to the top of the list
            this.transactions.unshift(detail)
          }

          // ✅ Deduplicate transactions (defensive measure)
          this.transactions = this.transactions.filter(
            (v, i, a) => i === a.findIndex(t => String(t.id) === String(v.id) && t.type === v.type)
          )
        }

        return detail
      } catch (err) {
        console.error('[HistoryStore] Failed to fetch transaction details:', err)
        this.historyError = 'Failed to load transaction details'
        return null
      }
    },

    clearTransactionDetailsCache(type?: 'deposit' | 'withdrawal' | 'invoice' | 'check') {
      const api = useHistoryApi()
      api.clearTransactionDetailsCache(type)
    },

    async refreshHistory() {
      await Promise.all([
        this.fetchUserDeposits({ force: true }),
        this.fetchUserWithdrawals({ force: true }),
        this.fetchUserChecks({ force: true }),
        this.fetchUserInvoices({ force: true }),
      ])
    },

    /**
     * ✨ NEW FUNCTION ✨
     * Convert deposits, withdrawals, checks, and invoices into TransactionUI format
     * This populates the transactions array for display on the history page
     */
    async convertHistoryToTransactions() {
      try {
        const allTransactions: TransactionUI[] = []

        // Convert deposits
        this.deposits.forEach((deposit) => {
          allTransactions.push({
            id: deposit.id,
            publicId: '', // deposits don't have publicId
            type: 'deposit',
            amount: Number(deposit.amount) || 0,
            token: deposit.token || '',
            tokenId: 0, // would need to look up from token symbol
            tokenPrice: 0, // would need to fetch current price
            chain: deposit.chain || '',
            status: deposit.status || '',
            statusCheck: '',
            date: deposit.createdAt || new Date().toISOString(),
            address: '',
            txHash: '',
          } as TransactionUI)
        })

        // Convert withdrawals
        this.withdrawals.forEach((withdrawal: any) => {
          allTransactions.push({
            id: withdrawal.id,
            publicId: '',
            type: 'withdrawal',
            amount: Number(withdrawal.amount) || 0,
            token: withdrawal.token || '',
            tokenId: 0,
            tokenPrice: 0,
            chain: withdrawal.chain || '',
            status: withdrawal.status || '',
            statusCheck: '',
            date: withdrawal.createdAt || new Date().toISOString(),
            address: withdrawal.address || '',
            txHash: withdrawal.txHash || '',
          } as TransactionUI)
        })

        // Convert checks - ✅ FIX: Ensure all required fields are present
        this.checks.forEach((check: any) => {
          allTransactions.push({
            id: check.id || 0,
            publicId: check.publicId || '',
            type: 'check',
            amount: Number(check.amount) || 0,
            token: check.token || '',
            note: check.note || '',
            tokenId: check.tokenId || 0,
            tokenPrice: check.tokenPrice || 0,
            chain: check.chain || '',
            status: check.status || '',
            statusCheck: check.statusCheck || check.status || '',
            date: check.createdAt || new Date().toISOString(),
            address: '',
            txHash: '',
            expiresAt: check.expiresAt || '',
            creatorTelegramId: check.creatorTelegramId,
            creatorTelegramUsername: check.creatorTelegramUsername,
            activatedByTelegramId: check.activatedByTelegramId,
            activatedByUsername: check.activatedByUsername,
          } as TransactionUI)
        })

        // Convert invoices
        this.invoices.forEach((invoice: any) => {
          allTransactions.push({
            id: invoice.id || 0,
            publicId: invoice.publicId || '',
            type: 'invoice',
            description: invoice.description || '',
            amount: Number(invoice.amount) || 0,
            token: invoice.token || '',
            tokenId: invoice.tokenId || 0,
            tokenPrice: invoice.tokenPrice || 0,
            chain: invoice.chain || '',
            statusInvoice: invoice.statusInvoice || invoice.status || '',
            date: invoice.createdAt || new Date().toISOString(),
            address: '',
            txHash: '',
            creatorTelegramId: invoice.creatorTelegramId,
            activatedByUsername: invoice.activatedByUsername,
            activatedByTelegramId: invoice.activatedByTelegramId,
            creatorTelegramUsername: invoice.creatorTelegramUsername,
          } as TransactionUI)
        })

        // Sort by date (newest first)
        allTransactions.sort((a, b) => 
          new Date(b.date).getTime() - new Date(a.date).getTime()
        )

        this.transactions = allTransactions
        this.persistToStorage()
      } catch (err) {
        console.error('[HistoryStore] Failed to convert history to transactions:', err)
        this.historyError = 'Failed to process transaction history'
      }
    },

    clearHistory() {
      this.deposits = []
      this.withdrawals = []
      this.checks = []
      this.invoices = []
      this.transactions = []
      this.historyError = null
      this.lastFetched = null
      this.isLoading = false
      if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
    },

    invalidateCache() {
      this.lastFetched = null
      if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
    },
  },
})