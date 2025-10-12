// composables/useInvoiceApi.ts
import { useAuthApi } from './useAuthApi'
import { useInvoiceStore } from '@/stores/useInvoiceStore'
import type { InvoiceRequest, InvoiceResponse } from '~/types/invoice'

/**
 * useInvoiceApi - тонкий API слой для работы с инвойсами
 * - Использует fetchWithJwt из useAuthApi (авто-refresh токена)
 * - Интегрируется с useInvoiceStore для state management
 * - Обрабатывает все CRUD операции
 */
export function useInvoiceApi() {
  const { fetchWithJwt } = useAuthApi()
  const invoiceStore = useInvoiceStore()

  // ============ Helpers ============

  /**
   * Generic error handler with store integration
   */
  const handleApiError = (operationKey: string, error: any): never => {
    const message = error?.data?.message || error?.message || 'Unknown API error'
    invoiceStore.setError(operationKey, message)
    // eslint-disable-next-line no-console
    console.error(`[InvoiceAPI] ${operationKey} failed:`, error)
    throw error
  }

  /**
   * Safely clears error state after successful operation
   */
  const clearOperationError = (operationKey: string) => {
    invoiceStore.setError(operationKey, null)
  }

  // ============ Create Invoice ============

  /**
   * Creates a new invoice
   * - Updates store cache on success
   * - Returns created invoice
   */
  const createInvoice = async (payload: InvoiceRequest): Promise<InvoiceResponse> => {
    const opKey = 'create'
    invoiceStore.setLoading(opKey, true)
    clearOperationError(opKey)

    try {
      const response = await fetchWithJwt<InvoiceResponse>('/invoices/create', {
        method: 'POST',
        body: payload,
      })

      const invoice = response.data
      if (!invoice) {
        throw new Error('No invoice data in response')
      }

      // Add to store cache
      invoiceStore.addInvoiceToCache(invoice)
      
      // Invalidate user list to trigger refetch
      invoiceStore.invalidateUserInvoices()

      return invoice
    } catch (error) {
      handleApiError(opKey, error)
    } finally {
      invoiceStore.setLoading(opKey, false)
    }
  }

  // ============ Activate Invoice ============

  /**
   * Activates an invoice by publicId
   * - Updates invoice in all relevant caches
   */
  const activateInvoice = async (publicId: string): Promise<InvoiceResponse> => {
    const opKey = `activate:${publicId}`
    invoiceStore.setLoading(opKey, true)
    clearOperationError(opKey)

    try {
      const response = await fetchWithJwt<InvoiceResponse>('/invoices/activate', {
        method: 'POST',
        params: { publicId },
      })

      const invoice = response.data
      if (!invoice) {
        throw new Error('No invoice data in response')
      }

      // Sync across all caches (single, user list, status lists)
      invoiceStore.syncInvoiceAcrossCaches(invoice)

      return invoice
    } catch (error) {
      handleApiError(opKey, error)
    } finally {
      invoiceStore.setLoading(opKey, false)
    }
  }

  // ============ Cancel Invoice ============

  /**
   * Cancels an invoice by publicId
   * - Updates invoice in all relevant caches
   */
  const cancelInvoice = async (publicId: string): Promise<InvoiceResponse> => {
    const opKey = `cancel:${publicId}`
    invoiceStore.setLoading(opKey, true)
    clearOperationError(opKey)

    try {
      const response = await fetchWithJwt<InvoiceResponse>('/invoices/cancel', {
        method: 'POST',
        params: { publicId },
      })

      const invoice = response.data
      if (!invoice) {
        throw new Error('No invoice data in response')
      }

      // Sync across all caches
      invoiceStore.syncInvoiceAcrossCaches(invoice)

      return invoice
    } catch (error) {
      handleApiError(opKey, error)
    } finally {
      invoiceStore.setLoading(opKey, false)
    }
  }

  // ============ Get Invoice by ID ============

  /**
   * Fetches single invoice by publicId
   * - Uses cache if valid
   * - Force refresh with forceRefresh=true
   */
  const getInvoiceById = async (
    publicId: string,
    options: { forceRefresh?: boolean } = {}
  ): Promise<InvoiceResponse> => {
    const opKey = `get:${publicId}`
    const cacheKey = `invoice:${publicId}`

    // Check cache first (unless force refresh)
    if (!options.forceRefresh && invoiceStore.isCacheValid(cacheKey)) {
      const cached = invoiceStore.getInvoiceFromCache(publicId)
      if (cached) {
        return cached
      }
    }

    invoiceStore.setLoading(opKey, true)
    clearOperationError(opKey)

    try {
      const response = await fetchWithJwt<InvoiceResponse>(`/invoices/${publicId}`, {
        method: 'GET',
      })

      const invoice = response.data
      if (!invoice) {
        throw new Error('No invoice data in response')
      }

      // Update cache
      invoiceStore.addInvoiceToCache(invoice)

      return invoice
    } catch (error) {
      handleApiError(opKey, error)
    } finally {
      invoiceStore.setLoading(opKey, false)
    }
  }

  // ============ Get Invoices by Status ============

  /**
   * Fetches invoices filtered by status
   * - Uses cache if valid
   * - Force refresh with forceRefresh=true
   */
  const getInvoicesByStatus = async (
    status: string,
    options: { forceRefresh?: boolean } = {}
  ): Promise<InvoiceResponse[]> => {
    const opKey = `status:${status}`

    // Check cache first
    if (!options.forceRefresh && invoiceStore.isCacheValid(opKey)) {
      const cached = invoiceStore.getInvoicesByStatusFromCache(status)
      if (cached) {
        return cached
      }
    }

    invoiceStore.setLoading(opKey, true)
    clearOperationError(opKey)

    try {
      const response = await fetchWithJwt<InvoiceResponse[]>('/invoices/status', {
        method: 'GET',
        params: { status },
      })

      const invoices = response.data
      if (!invoices) {
        throw new Error('No invoices data in response')
      }

      // Update cache
      invoiceStore.setInvoicesByStatusList(status, invoices)

      return invoices
    } catch (error) {
      handleApiError(opKey, error)
    } finally {
      invoiceStore.setLoading(opKey, false)
    }
  }

  // ============ Get User Invoices ============

  /**
   * Fetches all invoices for current user
   * - Uses cache if valid
   * - Force refresh with forceRefresh=true
   */
  const getUserInvoices = async (
    options: { forceRefresh?: boolean } = {}
  ): Promise<InvoiceResponse[]> => {
    const opKey = 'user:invoices'

    // Check cache first
    if (!options.forceRefresh && invoiceStore.isCacheValid(opKey)) {
      if (invoiceStore.userInvoices.length > 0) {
        return invoiceStore.userInvoices
      }
    }

    invoiceStore.setLoading(opKey, true)
    clearOperationError(opKey)

    try {
      const response = await fetchWithJwt<InvoiceResponse[]>('/invoices/user', {
        method: 'GET',
      })

      const invoices = response.data
      if (!invoices) {
        throw new Error('No invoices data in response')
      }

      // Update store
      invoiceStore.setUserInvoicesList(invoices)

      return invoices
    } catch (error) {
      handleApiError(opKey, error)
    } finally {
      invoiceStore.setLoading(opKey, false)
    }
  }

  // ============ Batch Operations ============

  /**
   * Prefetch multiple invoices by publicIds
   * - Optimized batch loading
   * - Only fetches missing/stale items
   */
  const prefetchInvoices = async (publicIds: string[]): Promise<void> => {
    const toFetch = publicIds.filter(id => {
      const cacheKey = `invoice:${id}`
      return !invoiceStore.isCacheValid(cacheKey)
    })

    if (toFetch.length === 0) return

    // Parallel fetch for better performance
    await Promise.allSettled(
      toFetch.map(id => getInvoiceById(id))
    )
  }

  // ============ Cache Control ============

  /**
   * Manually refresh single invoice
   */
  const refreshInvoice = async (publicId: string): Promise<InvoiceResponse> => {
    return getInvoiceById(publicId, { forceRefresh: true })
  }

  /**
   * Manually refresh user invoices list
   */
  const refreshUserInvoices = async (): Promise<InvoiceResponse[]> => {
    return getUserInvoices({ forceRefresh: true })
  }

  /**
   * Manually refresh invoices by status
   */
  const refreshInvoicesByStatus = async (status: string): Promise<InvoiceResponse[]> => {
    return getInvoicesByStatus(status, { forceRefresh: true })
  }

  return {
    // CRUD operations
    createInvoice,
    activateInvoice,
    cancelInvoice,
    getInvoiceById,
    getInvoicesByStatus,
    getUserInvoices,
    
    // Batch operations
    prefetchInvoices,
    
    // Cache control
    refreshInvoice,
    refreshUserInvoices,
    refreshInvoicesByStatus,
  }
}