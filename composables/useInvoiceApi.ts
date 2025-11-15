// composables/useInvoiceApi.ts
import { ref } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'
import type {
  Invoice,
  InvoiceRequest,
  InvoiceSingleResponse,
  InvoiceListResponse,
} from '@/types/invoice'

/**
 * ====== Utilities ======
 */
type ApiFnResult<T> = Promise<T>

function normalizeErrorMessage(err: unknown, fallback = 'Unknown API error'): string {
  if (!err) return fallback
  if (typeof err === 'string') return err
  if (err instanceof Error) return err.message || fallback
  try {
    // try to extract message-like fields
    const anyErr = err as Record<string, unknown>
    if (typeof anyErr?.message === 'string') return anyErr.message
    if (typeof anyErr?.error === 'string') return anyErr.error
  } catch {
    return fallback
  }
  return fallback
}

/**
 * ====== useInvoiceApi Composable ======
 * Low-level API wrapper for invoice-related endpoints
 * Uses useAuthApi for JWT handling/refresh.
 * Не управляет хранилищем — store делает это.
 */
export function useInvoiceApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()
  const localBusy = ref(false)

  /**
   * Internal wrapper to call fetchWithJwt and normalize responses + errors.
   * Keeps generics for full typing safety.
   */
  async function callApi<TResponse, TData = TResponse extends { data: infer D } ? D : unknown>(
    path: string,
    init?: RequestInit & { params?: Record<string, unknown> },
  ): ApiFnResult<TData> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    try {
      localBusy.value = true
      // fetchWithJwt is expected to return parsed JSON matching TResponse
      const res = await fetchWithJwt<TResponse>(path, init ?? {})
      // @ts-expect-error - index signature for 'data' is handled by TResponse
      const data = (res as unknown as { data?: TData }).data
      if (data === undefined || data === null) {
        const message = (res as unknown as { message?: string })?.message ?? 'Empty response'
        throw new Error(message)
      }
      return data
    } catch (err: unknown) {
      const msg = normalizeErrorMessage(err, 'API request failed')
      // Keep error shape simple — store/actions will wrap or rethrow as needed
      throw new Error(msg)
    } finally {
      localBusy.value = false
    }
  }

  /**
   * Create a new invoice
   */
  async function createInvoice(payload: InvoiceRequest): Promise<Invoice> {
    return callApi<InvoiceSingleResponse, Invoice>('/invoices/create', {
      method: 'POST',
      body: payload,
    })
  }

  /**
   * Activate an existing invoice
   */
  async function activateInvoice(publicId: string): Promise<Invoice> {
    if (!publicId) throw new Error('Public ID is required')
    return callApi<InvoiceSingleResponse, Invoice>('/invoices/activate', {
      method: 'POST',
      params: { publicId },
    })
  }

  /**
   * Cancel an invoice
   */
  async function cancelInvoice(publicId: string): Promise<Invoice> {
    if (!publicId) throw new Error('Public ID is required')
    return callApi<InvoiceSingleResponse, Invoice>('/invoices/cancel', {
      method: 'POST',
      params: { publicId },
    })
  }

  /**
   * Fetch invoice by public ID
   */
  async function getInvoiceById(publicId: string): Promise<Invoice> {
    if (!publicId) throw new Error('Public ID is required')
    return callApi<InvoiceSingleResponse, Invoice>(`/invoices/${publicId}`, {
      method: 'GET',
    })
  }

  /**
   * Fetch invoices by status
   */
  async function getInvoicesByStatus(status: string): Promise<Invoice[]> {
    if (!status) throw new Error('Status is required')
    return callApi<InvoiceListResponse, Invoice[]>('/invoices/status', {
      method: 'GET',
      params: { status },
    })
  }

  /**
   * Fetch all invoices for the current user
   */
  async function getUserInvoices(): Promise<Invoice[]> {
    return callApi<InvoiceListResponse, Invoice[]>('/invoices/user', {
      method: 'GET',
    })
  }

  /**
   * Fetch multiple invoices by public IDs (batch operation)
   */
  async function getInvoicesBatch(publicIds: string[]): Promise<Invoice[]> {
    if (!Array.isArray(publicIds) || publicIds.length === 0) return []
    const results = await Promise.allSettled(publicIds.map((id) => getInvoiceById(id)))
    return results
      .filter((r): r is PromiseFulfilledResult<Invoice> => r.status === 'fulfilled')
      .map((r) => r.value)
  }

  return {
    // CRUD-like operations
    createInvoice,
    activateInvoice,
    cancelInvoice,

    // Query methods
    getInvoiceById,
    getInvoicesByStatus,
    getUserInvoices,
    getInvoicesBatch,

    // Auth helper
    isAuthenticated,

    // internal
    _localBusy: localBusy,
  }
}

/**
 * ====== useFullInvoiceApi Composable ======
 * Backwards-compatible alias / higher-level wrapper
 */
export function useFullInvoiceApi() {
  const api = useInvoiceApi()
  return {
    ...api,
    fetchInvoicesByStatus: api.getInvoicesByStatus,
    fetchUserInvoices: api.getUserInvoices,
  }
}