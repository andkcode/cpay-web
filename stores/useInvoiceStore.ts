// stores/useInvoiceStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useInvoiceApi } from '@/composables/useInvoiceApi'

/**
 * Invoice Data Types (self-contained)
 */
export interface InvoiceRequest {
  amount: number
  currency: string
  description?: string
}

export interface InvoiceResponse {
  publicId: string
  status: string
  amount: number
  currency: string
  createdAt: string
  updatedAt?: string
  [key: string]: any
}

const CACHE_TTL = 1000 * 60 * 5 // 5 minutes

export const useInvoiceStore = defineStore('invoice', () => {
  const auth = useAuthStore()
  const api = useInvoiceApi()

  // ─── State ──────────────────────────────────────────────
  const invoiceMap = ref<Record<string, InvoiceResponse>>({})
  const invoicesByStatus = ref<Record<string, InvoiceResponse[]>>({})
  const userInvoices = ref<InvoiceResponse[]>([])
  const lastFetched = ref<Record<string, number>>({}) // key → timestamp

  const isLoadingInvoices = ref(false)
  const invoicesError = ref<string | null>(null)

  // ─── Computed ───────────────────────────────────────────
  const totalInvoicesCount = computed(() => userInvoices.value.length)

  const availableStatuses = computed(() => {
    const statuses = new Set(userInvoices.value.map(inv => inv.status))
    return Array.from(statuses)
  })

  const hasInvoices = computed(() => Object.keys(invoiceMap.value).length > 0)
  const hasInvoiceException = computed(() => !!invoicesError.value)

  // ─── Helpers ────────────────────────────────────────────
  function isCacheValid(key: string): boolean {
    const ts = lastFetched.value[key]
    return ts ? Date.now() - ts < CACHE_TTL : false
  }

  function getCachedInvoice(publicId: string): InvoiceResponse | null {
    return invoiceMap.value[publicId] || null
  }

  function getCachedInvoicesByStatus(status: string): InvoiceResponse[] | null {
    return invoicesByStatus.value[status] || null
  }

  function updateCacheTimestamp(key: string) {
    lastFetched.value[key] = Date.now()
  }

  function clearCacheTimestamp(key: string) {
    delete lastFetched.value[key]
  }

  function addInvoiceToCache(invoice: InvoiceResponse) {
    invoiceMap.value[invoice.publicId] = invoice
    updateCacheTimestamp(`invoice:${invoice.publicId}`)
  }

  function setInvoicesByStatus(status: string, invoices: InvoiceResponse[]) {
    invoicesByStatus.value[status] = invoices
    invoices.forEach(inv => addInvoiceToCache(inv))
    updateCacheTimestamp(`status:${status}`)
  }

  function setUserInvoices(invoices: InvoiceResponse[]) {
    userInvoices.value = invoices
    invoices.forEach(inv => addInvoiceToCache(inv))
    updateCacheTimestamp('user:invoices')
  }

  function clearAll() {
    invoiceMap.value = {}
    invoicesByStatus.value = {}
    userInvoices.value = []
    lastFetched.value = {}
    invoicesError.value = null
  }

  // ─── API Actions ────────────────────────────────────────
  async function fetchUserInvoices(options?: { force?: boolean }) {
    const force = options?.force ?? false

    if (!auth.isAuthenticated) throw new invoicesError('Not authenticated')

    if (!force && isCacheValid('user:invoices') && userInvoices.value.length > 0) {
      return userInvoices.value
    }

    try {
      isLoadingInvoices.value = true
      invoicesError.value = null

      const invoices = await api.getUserInvoices()
      setUserInvoices(invoices)
      return invoices
    } catch (err: any) {
      invoicesError.value = err?.message || 'Failed to fetch user invoices'
      throw err
    } finally {
      isLoadingInvoices.value = false
    }
  }

  async function fetchInvoicesByStatus(status: string, options?: { force?: boolean }) {
    const force = options?.force ?? false

    if (!auth.isAuthenticated) throw new invoicesError('Not authenticated')

    if (!force && isCacheValid(`status:${status}`) && invoicesByStatus.value[status]) {
      return invoicesByStatus.value[status]
    }

    try {
      isLoadingInvoices.value = true
      invoicesError.value = null

      const invoices = await api.getInvoicesByStatus(status)
      setInvoicesByStatus(status, invoices)
      return invoices
    } catch (err: any) {
      invoicesError.value = err?.message || 'Failed to fetch invoices by status'
      throw err
    } finally {
      isLoadingInvoices.value = false
    }
  }

  async function fetchInvoiceById(publicId: string, options?: { force?: boolean }) {
    const force = options?.force ?? false

    if (!auth.isAuthenticated) throw new invoicesError('Not authenticated')

    if (!force && isCacheValid(`invoice:${publicId}`) && invoiceMap.value[publicId]) {
      return invoiceMap.value[publicId]
    }

    try {
      isLoadingInvoices.value = true
      invoicesError.value = null

      const invoice = await api.getInvoiceById(publicId)
      addInvoiceToCache(invoice)
      return invoice
    } catch (err: any) {
      invoicesError.value = err?.message || 'Failed to fetch invoice'
      throw err
    } finally {
      isLoadingInvoices.value = false
    }
  }

  async function createInvoice(payload: InvoiceRequest) {
    if (!auth.isAuthenticated) throw new invoicesError('Not authenticated')

    try {
      isLoadingInvoices.value = true
      invoicesError.value = null

      const invoice = await api.createInvoice(payload)
      addInvoiceToCache(invoice)
      userInvoices.value.push(invoice)
      return invoice
    } catch (err: any) {
      invoicesError.value = err?.message || 'Failed to create invoice'
      throw err
    } finally {
      isLoadingInvoices.value = false
    }
  }

  async function activateInvoice(publicId: string) {
    if (!auth.isAuthenticated) throw new invoicesError('Not authenticated')

    try {
      isLoadingInvoices.value = true
      invoicesError.value = null

      const invoice = await api.activateInvoice(publicId)
      addInvoiceToCache(invoice)
      return invoice
    } catch (err: any) {
      invoicesError.value = err?.message || 'Failed to activate invoice'
      throw err
    } finally {
      isLoadingInvoices.value = false
    }
  }

  async function cancelInvoice(publicId: string) {
    if (!auth.isAuthenticated) throw new invoicesError('Not authenticated')

    try {
      isLoadingInvoices.value = true
      invoicesError.value = null

      const invoice = await api.cancelInvoice(publicId)
      addInvoiceToCache(invoice)
      return invoice
    } catch (err: any) {
      invoicesError.value = err?.message || 'Failed to cancel invoice'
      throw err
    } finally {
      isLoadingInvoices.value = false
    }
  }

  // ─── Watchers ───────────────────────────────────────────
  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) clearAll()
    }
  )

  // ─── Return ──────────────────────────────────────────────
  return {
    // state
    invoiceMap,
    invoicesByStatus,
    userInvoices,
    isLoadingInvoices,
    invoicesError,

    // computed
    hasInvoices,
    hasInvoiceException,
    totalInvoicesCount,
    availableStatuses,

    // helpers
    getCachedInvoice,
    getCachedInvoicesByStatus,
    isCacheValid,

    // actions
    fetchUserInvoices,
    fetchInvoicesByStatus,
    fetchInvoiceById,
    createInvoice,
    activateInvoice,
    cancelInvoice,
    clearAll,
  }
})
