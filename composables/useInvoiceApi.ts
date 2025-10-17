// composables/useInvoiceApi.ts
import { useAuthApi } from '@/composables/useAuthApi'
import type { InvoiceRequest, InvoiceResponse } from '~/types/invoice'

/**
 * ====== API Response Types ======
 */
interface InvoiceSingleResponse {
  status: string
  data: InvoiceResponse
  message?: string
}

interface InvoiceListResponse {
  status: string
  data: InvoiceResponse[]
  message?: string
}

/**
 * ====== useInvoiceApi Composable ======
 * Low-level API wrapper for invoice-related endpoints
 * Works with useAuthApi for JWT handling
 * Does NOT manage state — store handles caching & reactivity
 */
export function useInvoiceApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  /**
   * Create a new invoice
   */
  async function createInvoice(payload: InvoiceRequest): Promise<InvoiceResponse> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    try {
      const res = await fetchWithJwt<InvoiceSingleResponse>('/invoices/create', {
        method: 'POST',
        body: payload,
      })
      return res?.data
    } catch (err: any) {
      console.error('createInvoice error:', err)
      throw new Error(err?.message || 'Failed to create invoice')
    }
  }

  /**
   * Activate an existing invoice by publicId
   */
  async function activateInvoice(publicId: string): Promise<InvoiceResponse> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!publicId) {
      throw new Error('publicId is required')
    }

    try {
      const res = await fetchWithJwt<InvoiceSingleResponse>('/invoices/activate', {
        method: 'POST',
        params: { publicId },
      })
      return res?.data
    } catch (err: any) {
      console.error(`activateInvoice(${publicId}) error:`, err)
      throw new Error(err?.message || 'Failed to activate invoice')
    }
  }

  /**
   * Cancel an invoice by publicId
   */
  async function cancelInvoice(publicId: string): Promise<InvoiceResponse> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!publicId) {
      throw new Error('publicId is required')
    }

    try {
      const res = await fetchWithJwt<InvoiceSingleResponse>('/invoices/cancel', {
        method: 'POST',
        params: { publicId },
      })
      return res?.data
    } catch (err: any) {
      console.error(`cancelInvoice(${publicId}) error:`, err)
      throw new Error(err?.message || 'Failed to cancel invoice')
    }
  }

  /**
   * Get a single invoice by publicId
   */
  async function getInvoiceById(publicId: string): Promise<InvoiceResponse> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!publicId) {
      throw new Error('publicId is required')
    }

    try {
      const res = await fetchWithJwt<InvoiceSingleResponse>(`/invoices/${publicId}`, {
        method: 'GET',
      })
      return res?.data
    } catch (err: any) {
      console.error(`getInvoiceById(${publicId}) error:`, err)
      throw new Error(err?.message || 'Failed to fetch invoice')
    }
  }

  /**
   * Get invoices filtered by status
   */
  async function getInvoicesByStatus(status: string): Promise<InvoiceResponse[]> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!status) {
      throw new Error('Status is required')
    }

    try {
      const res = await fetchWithJwt<InvoiceListResponse>('/invoices/status', {
        method: 'GET',
        params: { status },
      })
      return res?.data ?? []
    } catch (err: any) {
      console.error(`getInvoicesByStatus(${status}) error:`, err)
      throw new Error(err?.message || `Failed to fetch invoices by status`)
    }
  }

  /**
   * Get all invoices for current user
   */
  async function getUserInvoices(): Promise<InvoiceResponse[]> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    try {
      const res = await fetchWithJwt<InvoiceListResponse>('/invoices/user', {
        method: 'GET',
      })
      return res?.data ?? []
    } catch (err: any) {
      console.error('getUserInvoices error:', err)
      throw new Error(err?.message || 'Failed to fetch user invoices')
    }
  }

  /**
   * Prefetch multiple invoices (returns successful results only)
   */
  async function getInvoicesBatch(publicIds: string[]): Promise<InvoiceResponse[]> {
    if (!Array.isArray(publicIds) || publicIds.length === 0) {
      return []
    }

    const results = await Promise.allSettled(publicIds.map(id => getInvoiceById(id)))
    return results
      .filter(r => r.status === 'fulfilled')
      .map(r => (r as PromiseFulfilledResult<InvoiceResponse>).value)
  }

  return {
    // CRUD
    createInvoice,
    activateInvoice,
    cancelInvoice,

    // Read
    getInvoiceById,
    getInvoicesByStatus,
    getUserInvoices,

    // Batch
    getInvoicesBatch,

    // Auth
    isAuthenticated,
  }
}

/**
 * ====== useFullInvoiceApi Composable ======
 * High-level wrapper that integrates store logic if needed
 * Use this in components for auto-sync & caching
 */
export function useFullInvoiceApi() {
  const api = useInvoiceApi()

  return {
    ...api,
    // Aliases for backward compatibility
    fetchInvoicesByStatus: api.getInvoicesByStatus,
    fetchUserInvoices: api.getUserInvoices,
  }
}
