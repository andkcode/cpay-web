// stores/useInvoiceStore.ts
import { defineStore } from 'pinia'
import { watch } from 'vue'
import { useInvoiceApi } from '@/composables/useInvoiceApi'
import { useAuthStore } from '@/stores/useAuthStore'
import type { Invoice, InvoiceRequest } from '@/types/invoice'

const CACHE_TTL = 1000 * 60 * 5 // 5 minutes

/**
 * Cache entry interfaces
 */
interface CacheEntry {
  data: Invoice
  timestamp: number
}

interface StatusCacheEntry {
  data: Invoice[]
  timestamp: number
}

/**
 * Centralized error normalization for store-level handling
 */
function normalizeStoreError(err: unknown, fallback = 'Store operation failed'): string {
  if (!err) return fallback
  if (err instanceof Error) return err.message || fallback
  try {
    const anyErr = err as Record<string, unknown>
    if (typeof anyErr?.message === 'string') return anyErr.message
  } catch {
    return fallback
  }
  return fallback
}

/**
 * Pinia store: options-style for clear state/getters/actions structure.
 */
export const useInvoiceStore = defineStore('invoice', {
  state: () => ({
    // primary in-memory caches
    invoicesById: new Map<string, CacheEntry>() as Map<string, CacheEntry>,
    invoicesByStatus: new Map<string, StatusCacheEntry>() as Map<string, StatusCacheEntry>,

    // user's invoices (source of truth for lists)
    userInvoicesData: [] as Invoice[],

    // loading flags
    isCreating: false,
    isLoadingInvoices: false,
    loadingById: new Map<string, boolean>() as Map<string, boolean>,
    loadingByStatus: new Map<string, boolean>() as Map<string, boolean>,
    activatingMap: new Map<string, boolean>() as Map<string, boolean>,
    cancellingMap: new Map<string, boolean>() as Map<string, boolean>,

    // errors
    createError: null as string | null,
    invoicesError: null as string | null,
    errorById: new Map<string, string>() as Map<string, string>,
    errorByStatus: new Map<string, string>() as Map<string, string>,
    activateError: new Map<string, string>() as Map<string, string>,
    cancelError: new Map<string, string>() as Map<string, string>,
  }),

  getters: {
    // Sorted user invoices (most recent first)
    userInvoices(state): Invoice[] {
      return [...state.userInvoicesData].sort((a, b) => {
        const ta = new Date(a.createdAt || 0).getTime()
        const tb = new Date(b.createdAt || 0).getTime()
        return tb - ta
      })
    },

    hasUserInvoices(state): boolean {
      return state.userInvoicesData.length > 0
    },

    activeInvoices(state): Invoice[] {
      return this.userInvoices.filter((i) => i.status === 'ACTIVE')
    },

    pendingInvoices(state): Invoice[] {
      return this.userInvoices.filter((i) => i.status === 'PENDING')
    },

    completedInvoices(state): Invoice[] {
      return this.userInvoices.filter((i) => i.status === 'COMPLETED' || i.status === 'CANCELLED')
    },

    availableStatuses(state): string[] {
      const s = new Set<string>(state.userInvoicesData.map((inv) => inv.status))
      return Array.from(s)
    },

    hasAnyLoading(state): boolean {
      return (
        state.isCreating ||
        state.isLoadingInvoices ||
        state.loadingById.size > 0 ||
        state.loadingByStatus.size > 0 ||
        state.activatingMap.size > 0 ||
        state.cancellingMap.size > 0
      )
    },

    hasAnyError(state): boolean {
      return (
        !!state.createError ||
        !!state.invoicesError ||
        state.errorById.size > 0 ||
        state.errorByStatus.size > 0 ||
        state.activateError.size > 0 ||
        state.cancelError.size > 0
      )
    },
  },

  actions: {
    // ─── Helpers / Cache utils ──────────────────────────────
    isEntryValid(ts: number) {
      return Date.now() - ts < CACHE_TTL
    },

    getCachedInvoice(publicId: string): Invoice | null {
      this.cleanupExpiredCache()
      const e = this.invoicesById.get(publicId)
      if (!e) return null
      if (!this.isEntryValid(e.timestamp)) {
        this.invoicesById.delete(publicId)
        return null
      }
      return e.data
    },

    setCachedInvoice(invoice: Invoice) {
      this.invoicesById.set(invoice.publicId, { data: invoice, timestamp: Date.now() })

      // keep userInvoicesData in sync (replace or push)
      const idx = this.userInvoicesData.findIndex((i) => i.publicId === invoice.publicId)
      if (idx !== -1) {
        this.userInvoicesData.splice(idx, 1, invoice)
      } else {
        this.userInvoicesData.push(invoice)
      }
    },

    removeCachedInvoice(publicId: string) {
      this.invoicesById.delete(publicId)
      const idx = this.userInvoicesData.findIndex((i) => i.publicId === publicId)
      if (idx !== -1) this.userInvoicesData.splice(idx, 1)
    },

    getCachedStatusInvoices(status: string): Invoice[] | null {
      this.cleanupExpiredCache()
      const e = this.invoicesByStatus.get(status)
      if (!e) return null
      if (!this.isEntryValid(e.timestamp)) {
        this.invoicesByStatus.delete(status)
        return null
      }
      return e.data
    },

    setCachedStatusInvoices(status: string, invoices: Invoice[]) {
      this.invoicesByStatus.set(status, { data: invoices, timestamp: Date.now() })
      // update per-id cache and userInvoicesData
      for (const i of invoices) {
        this.setCachedInvoice(i)
      }
    },

    setUserInvoices(invoices: Invoice[]) {
      // replace entire array with fresh data (keeps timestamps updated)
      this.userInvoicesData = invoices.slice()
      for (const i of invoices) {
        this.invoicesById.set(i.publicId, { data: i, timestamp: Date.now() })
      }
    },

    invalidateCache() {
      this.invoicesById.clear()
      this.invoicesByStatus.clear()
    },

    cleanupExpiredCache() {
      const now = Date.now()

      for (const [key, entry] of this.invoicesById.entries()) {
        if (now - entry.timestamp >= CACHE_TTL) {
          this.invoicesById.delete(key)
        }
      }

      for (const [key, entry] of this.invoicesByStatus.entries()) {
        if (now - entry.timestamp >= CACHE_TTL) {
          this.invoicesByStatus.delete(key)
        }
      }
    },

    // ─── Loading / Error helpers ────────────────────────────
    setLoadingMap(map: Map<string, boolean>, key: string, value: boolean) {
      if (value) map.set(key, true)
      else map.delete(key)
    },

    setErrorMap(map: Map<string, string>, key: string, value: string | null) {
      if (value) map.set(key, value)
      else map.delete(key)
    },

    clearAllErrors() {
      this.createError = null
      this.invoicesError = null
      this.errorById.clear()
      this.errorByStatus.clear()
      this.activateError.clear()
      this.cancelError.clear()
    },

    // ─── Actions (networking + state) ───────────────────────
    /**
     * Fetch all invoices for current user (with in-memory TTL caching)
     */
    async fetchUserInvoices(options?: { force?: boolean }) {
      const api = useInvoiceApi()
      const force = options?.force ?? false

      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.invoicesError = msg
        throw new Error(msg)
      }

      // Best-effort TTL: if any entry is valid, return cached list
      if (!force && this.userInvoicesData.length > 0) {
        const anyValid = this.userInvoicesData.some(i => {
          const e = this.invoicesById.get(i.publicId)
          return e ? this.isEntryValid(e.timestamp) : false
        })
        if (anyValid) return this.userInvoices
      }

      try {
        this.isLoadingInvoices = true
        this.invoicesError = null
        const invoices = await api.getUserInvoices()
        this.setUserInvoices(invoices)
        return this.userInvoices
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to fetch user invoices')
        this.invoicesError = msg
        console.error('[InvoiceStore] fetchUserInvoices failed:', err)
        throw new Error(msg)
      } finally {
        this.isLoadingInvoices = false
      }
    },

    /**
     * Fetch invoice by publicId (uses per-id cache)
     */
    async fetchInvoiceById(publicId: string, options?: { force?: boolean }) {
      const api = useInvoiceApi()
      const force = options?.force ?? false
      if (!publicId) throw new Error('publicId is required')

      const cached = !force ? this.getCachedInvoice(publicId) : null
      if (cached) return cached

      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.setErrorMap(this.errorById, publicId, msg)
        throw new Error(msg)
      }

      try {
        this.setLoadingMap(this.loadingById, publicId, true)
        this.setErrorMap(this.errorById, publicId, null)

        const invoice = await api.getInvoiceById(publicId)
        this.setCachedInvoice(invoice)
        return invoice
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to fetch invoice by id')
        this.setErrorMap(this.errorById, publicId, msg)
        console.error(`[InvoiceStore] fetchInvoiceById(${publicId}) failed:`, err)
        throw new Error(msg)
      } finally {
        this.setLoadingMap(this.loadingById, publicId, false)
      }
    },

    /**
     * Fetch invoices by status (cached)
     */
    async fetchInvoicesByStatus(status: string, options?: { force?: boolean }) {
      const api = useInvoiceApi()
      const force = options?.force ?? false
      if (!status) throw new Error('status is required')

      const cached = !force ? this.getCachedStatusInvoices(status) : null
      if (cached) return cached

      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.setErrorMap(this.errorByStatus, status, msg)
        throw new Error(msg)
      }

      try {
        this.setLoadingMap(this.loadingByStatus, status, true)
        this.setErrorMap(this.errorByStatus, status, null)

        const invoices = await api.getInvoicesByStatus(status)
        this.setCachedStatusInvoices(status, invoices)
        return invoices
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to fetch invoices by status')
        this.setErrorMap(this.errorByStatus, status, msg)
        console.error(`[InvoiceStore] fetchInvoicesByStatus(${status}) failed:`, err)
        throw new Error(msg)
      } finally {
        this.setLoadingMap(this.loadingByStatus, status, false)
      }
    },

    /**
     * Create a new invoice
     */
    async createInvoice(payload: InvoiceRequest) {
      const api = useInvoiceApi()

      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.createError = msg
        throw new Error(msg)
      }

      try {
        this.isCreating = true
        this.createError = null
        const created = await api.createInvoice(payload)
        this.setCachedInvoice(created)
        return created
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to create invoice')
        this.createError = msg
        console.error('[InvoiceStore] createInvoice failed:', err)
        throw new Error(msg)
      } finally {
        this.isCreating = false
      }
    },

    /**
     * Activate an invoice
     */
    async activateInvoice(publicId: string) {
      const api = useInvoiceApi()
      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.setErrorMap(this.activateError, publicId, msg)
        throw new Error(msg)
      }

      try {
        this.setLoadingMap(this.activatingMap, publicId, true)
        this.setErrorMap(this.activateError, publicId, null)

        const updated = await api.activateInvoice(publicId)
        this.setCachedInvoice(updated)
        return updated
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to activate invoice')
        this.setErrorMap(this.activateError, publicId, msg)
        console.error(`[InvoiceStore] activateInvoice(${publicId}) failed:`, err)
        throw new Error(msg)
      } finally {
        this.setLoadingMap(this.activatingMap, publicId, false)
      }
    },

    /**
     * Cancel an invoice
     */
    async cancelInvoice(publicId: string) {
      const api = useInvoiceApi()
      if (!api.isAuthenticated.value) {
        const msg = 'Not authenticated'
        this.setErrorMap(this.cancelError, publicId, msg)
        throw new Error(msg)
      }

      try {
        this.setLoadingMap(this.cancellingMap, publicId, true)
        this.setErrorMap(this.cancelError, publicId, null)

        const updated = await api.cancelInvoice(publicId)
        this.setCachedInvoice(updated)
        return updated
      } catch (err: unknown) {
        const msg = normalizeStoreError(err, 'Failed to cancel invoice')
        this.setErrorMap(this.cancelError, publicId, msg)
        console.error(`[InvoiceStore] cancelInvoice(${publicId}) failed:`, err)
        throw new Error(msg)
      } finally {
        this.setLoadingMap(this.cancellingMap, publicId, false)
      }
    },

    /**
     * Force refresh all caches for user's invoices
     */
    async refreshUserInvoices() {
      return this.fetchUserInvoices({ force: true })
    },

    // ─── Cleanup / lifecycle ────────────────────────────────
    _bindAuthWatcher() {
      // internal helper — called lazily in plugin or on first use
      const auth = useAuthStore()
      // keep store clean on logout
      watch(
        () => auth.isAuthenticated,
        (loggedIn) => {
          if (!loggedIn) {
            this.invoicesById.clear()
            this.invoicesByStatus.clear()
            this.userInvoicesData = []
            this.isCreating = false
            this.isLoadingInvoices = false
            this.loadingById.clear()
            this.loadingByStatus.clear()
            this.activatingMap.clear()
            this.cancellingMap.clear()
            this.clearAllErrors()
          }
        },
      )
    },
  },
})