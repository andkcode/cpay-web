// stores/useInvoiceStore.ts
// Pinia store (enterprise style): state / getters / actions separated, строгая типизация,
// уменьшенная реактивность с shallowRef для больших объектов, централизованная обработка кеша.

import { defineStore } from 'pinia'
import { computed, shallowRef, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useInvoiceApi } from '@/composables/useInvoiceApi'
import type { Invoice, InvoiceRequest } from '@/types/invoice'

const CACHE_TTL = 1000 * 60 * 5 // 5 minutes

export const useInvoiceStore = defineStore('invoice', {
  state: () => ({
    // большой объект — shallowRef уменьшит глубинную отслеживаемость реактивности
    invoiceMap: shallowRef<Record<string, Invoice>>({}) as Record<string, Invoice>,
    invoicesByStatus: shallowRef<Record<string, Invoice[]>>({}) as Record<string, Invoice[]>,
    userInvoices: ref<Invoice[]>([]),

    // timestamps cache (immutable primitive values)
    lastFetched: ref<Record<string, number>>({}) as Record<string, number>,

    // ui state
    isLoadingInvoices: ref(false),
    invoicesError: ref<string | null>(null),
  }),
  getters: {
    hasInvoices(state) {
      return Object.keys(state.invoiceMap).length > 0
    },
    hasInvoiceException(state) {
      return !!state.invoicesError
    },
    totalInvoicesCount(state) {
      return state.userInvoices.length
    },
    availableStatuses(state) {
      const s = new Set<string>(state.userInvoices.map((inv) => inv.status))
      return Array.from(s)
    },
  },
  actions: {
    // ─── Helpers (private-ish, but kept inside actions) ─────────────────
    isCacheValid(key: string): boolean {
      const ts = this.lastFetched[key]
      return !!ts && Date.now() - ts < CACHE_TTL
    },

    getCachedInvoice(publicId: string): Invoice | null {
      return this.invoiceMap[publicId] ?? null
    },

    getCachedInvoicesByStatus(status: string): Invoice[] | null {
      return this.invoicesByStatus[status] ?? null
    },

    updateCacheTimestamp(key: string) {
      // keep lastFetched reactive by replacing the object reference
      this.lastFetched = { ...this.lastFetched, [key]: Date.now() }
    },

    clearCacheTimestamp(key: string) {
      const copy = { ...this.lastFetched }
      delete copy[key]
      this.lastFetched = copy
    },

    addInvoiceToCache(invoice: Invoice) {
      // shallow update for performance
      this.invoiceMap = { ...this.invoiceMap, [invoice.publicId]: invoice }
      this.updateCacheTimestamp(`invoice:${invoice.publicId}`)
    },

    setInvoicesByStatus(status: string, invoices: Invoice[]) {
      this.invoicesByStatus = { ...this.invoicesByStatus, [status]: invoices }
      invoices.forEach((inv) => this.addInvoiceToCache(inv))
      this.updateCacheTimestamp(`status:${status}`)
    },

    setUserInvoices(invoices: Invoice[]) {
      this.userInvoices = invoices
      invoices.forEach((inv) => (this.invoiceMap = { ...this.invoiceMap, [inv.publicId]: inv }))
      this.updateCacheTimestamp('user:invoices')
    },

    clearAll() {
      this.invoiceMap = {}
      this.invoicesByStatus = {}
      this.userInvoices = []
      this.lastFetched = {}
      this.invoicesError = null
      this.isLoadingInvoices = false
    },

    // ─── API Actions (asynchronous) ───────────────────────────────────
    /**
     * Fetch user's invoices — uses store-level cache and can be forced.
     * Возвращает Invoice[] or throws Error.
     */
    async fetchUserInvoices(options?: { force?: boolean }): Promise<Invoice[]> {
      const force = options?.force ?? false
      const auth = useAuthStore()
      const api = useInvoiceApi()

      if (!auth.isAuthenticated) throw new Error('Not authenticated')

      if (!force && this.isCacheValid('user:invoices') && this.userInvoices.length > 0) {
        return this.userInvoices
      }

      try {
        this.isLoadingInvoices = true
        this.invoicesError = null
        const invoices = await api.getUserInvoices()
        this.setUserInvoices(invoices)
        return invoices
      } catch (err: unknown) {
        const message = err && typeof err === 'object' && 'message' in err ? (err as any).message : 'Failed to fetch user invoices'
        this.invoicesError = String(message)
        throw err
      } finally {
        this.isLoadingInvoices = false
      }
    },

    async fetchInvoicesByStatus(status: string, options?: { force?: boolean }): Promise<Invoice[]> {
      const force = options?.force ?? false
      const auth = useAuthStore()
      const api = useInvoiceApi()

      if (!auth.isAuthenticated) throw new Error('Not authenticated')

      if (!force && this.isCacheValid(`status:${status}`) && this.invoicesByStatus[status]) {
        return this.invoicesByStatus[status]
      }

      try {
        this.isLoadingInvoices = true
        this.invoicesError = null
        const invoices = await api.getInvoicesByStatus(status)
        this.setInvoicesByStatus(status, invoices)
        return invoices
      } catch (err: unknown) {
        const message = err && typeof err === 'object' && 'message' in err ? (err as any).message : 'Failed to fetch invoices by status'
        this.invoicesError = String(message)
        throw err
      } finally {
        this.isLoadingInvoices = false
      }
    },

    async fetchInvoiceById(publicId: string, options?: { force?: boolean }): Promise<Invoice> {
      const force = options?.force ?? false
      const auth = useAuthStore()
      const api = useInvoiceApi()

      if (!auth.isAuthenticated) throw new Error('Not authenticated')

      if (!force && this.isCacheValid(`invoice:${publicId}`) && this.invoiceMap[publicId]) {
        return this.invoiceMap[publicId]
      }

      try {
        this.isLoadingInvoices = true
        this.invoicesError = null
        const invoice = await api.getInvoiceById(publicId)
        this.addInvoiceToCache(invoice)
        return invoice
      } catch (err: unknown) {
        const message = err && typeof err === 'object' && 'message' in err ? (err as any).message : 'Failed to fetch invoice'
        this.invoicesError = String(message)
        throw err
      } finally {
        this.isLoadingInvoices = false
      }
    },

    async createInvoice(payload: InvoiceRequest): Promise<Invoice> {
      const auth = useAuthStore()
      const api = useInvoiceApi()

      if (!auth.isAuthenticated) throw new Error('Not authenticated')

      try {
        this.isLoadingInvoices = true
        this.invoicesError = null
        const invoice = await api.createInvoice(payload)
        this.addInvoiceToCache(invoice)
        this.userInvoices = [...this.userInvoices, invoice]
        return invoice
      } catch (err: unknown) {
        const message = err && typeof err === 'object' && 'message' in err ? (err as any).message : 'Failed to create invoice'
        this.invoicesError = String(message)
        throw err
      } finally {
        this.isLoadingInvoices = false
      }
    },

    async activateInvoice(publicId: string): Promise<Invoice> {
      const auth = useAuthStore()
      const api = useInvoiceApi()

      if (!auth.isAuthenticated) throw new Error('Not authenticated')

      try {
        this.isLoadingInvoices = true
        this.invoicesError = null
        const invoice = await api.activateInvoice(publicId)
        this.addInvoiceToCache(invoice)
        return invoice
      } catch (err: unknown) {
        const message = err && typeof err === 'object' && 'message' in err ? (err as any).message : 'Failed to activate invoice'
        this.invoicesError = String(message)
        throw err
      } finally {
        this.isLoadingInvoices = false
      }
    },

    async cancelInvoice(publicId: string): Promise<Invoice> {
      const auth = useAuthStore()
      const api = useInvoiceApi()

      if (!auth.isAuthenticated) throw new Error('Not authenticated')

      try {
        this.isLoadingInvoices = true
        this.invoicesError = null
        const invoice = await api.cancelInvoice(publicId)
        this.addInvoiceToCache(invoice)
        return invoice
      } catch (err: unknown) {
        const message = err && typeof err === 'object' && 'message' in err ? (err as any).message : 'Failed to cancel invoice'
        this.invoicesError = String(message)
        throw err
      } finally {
        this.isLoadingInvoices = false
      }
    },
  },
})

// Clear store on logout — use in root component or plugin
const auth = useAuthStore()
watch(
  () => auth.isAuthenticated,
  (loggedIn) => {
    if (!loggedIn) {
      const s = useInvoiceStore()
      s.clearAll()
    }
  }
)
