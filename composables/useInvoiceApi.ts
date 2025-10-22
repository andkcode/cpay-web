// composables/useInvoiceApi.ts
// Low-level API wrapper — чистый слой для сетевых вызовов.
// Не управляет состоянием — store это делает.
// Убирает any, добавляет generics и централизованную обработку ошибок.

import { Ref } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'
import type {
  Invoice,
  InvoiceRequest,
  InvoiceSingleResponse,
  InvoiceListResponse,
} from '@/types/invoice'

/**
 * ====== useInvoiceApi Composable (Refactored) ======
 * Low-level API wrapper for invoice-related endpoints.
 * Keeps strict typings and centralized error wrapping.
 */
export function useInvoiceApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi() as {
    fetchWithJwt<T>(url: string, opts?: RequestInit & { params?: Record<string, string> }): Promise<T>
    isAuthenticated: Ref<boolean>
  }

  function handleApiError(err: unknown, fallbackMessage: string): never {
    // Можно расширить: логирование, Sentry, конвертация HTTP ошибок.
    const message = err && typeof err === 'object' && 'message' in err ? (err as any).message : fallbackMessage
    // Консоль остаётся — команда сможет увидеть низкоуровневые ошибки при разработке
    // (в проде заменить на централизованный логгер).
    // eslint-disable-next-line no-console
    console.error('[useInvoiceApi]', message, err)
    throw new Error(message || fallbackMessage)
  }

  async function createInvoice(payload: InvoiceRequest): Promise<Invoice> {
    if (!isAuthenticated.value) {
      handleApiError(new Error('Not authenticated'), 'Not authenticated')
    }

    try {
      const res = await fetchWithJwt<InvoiceSingleResponse>('/invoices/create', {
        method: 'POST',
        body: payload as unknown as BodyInit,
      })
      if (!res?.data) throw new Error('Invalid createInvoice response')
      return res.data
    } catch (err) {
      return handleApiError(err, 'Failed to create invoice')
    }
  }

  async function activateInvoice(publicId: string): Promise<Invoice> {
    if (!isAuthenticated.value) {
      handleApiError(new Error('Not authenticated'), 'Not authenticated')
    }
    if (!publicId) {
      handleApiError(new Error('publicId is required'), 'publicId is required')
    }

    try {
      const res = await fetchWithJwt<InvoiceSingleResponse>('/invoices/activate', {
        method: 'POST',
        params: { publicId },
      })
      if (!res?.data) throw new Error('Invalid activateInvoice response')
      return res.data
    } catch (err) {
      return handleApiError(err, `Failed to activate invoice`)
    }
  }

  async function cancelInvoice(publicId: string): Promise<Invoice> {
    if (!isAuthenticated.value) {
      handleApiError(new Error('Not authenticated'), 'Not authenticated')
    }
    if (!publicId) {
      handleApiError(new Error('publicId is required'), 'publicId is required')
    }

    try {
      const res = await fetchWithJwt<InvoiceSingleResponse>('/invoices/cancel', {
        method: 'POST',
        params: { publicId },
      })
      if (!res?.data) throw new Error('Invalid cancelInvoice response')
      return res.data
    } catch (err) {
      return handleApiError(err, `Failed to cancel invoice`)
    }
  }

  async function getInvoiceById(publicId: string): Promise<Invoice> {
    if (!isAuthenticated.value) {
      handleApiError(new Error('Not authenticated'), 'Not authenticated')
    }
    if (!publicId) {
      handleApiError(new Error('publicId is required'), 'publicId is required')
    }

    try {
      const res = await fetchWithJwt<InvoiceSingleResponse>(`/invoices/${publicId}`, {
        method: 'GET',
      })
      if (!res?.data) throw new Error('Invalid getInvoiceById response')
      return res.data
    } catch (err) {
      return handleApiError(err, `Failed to fetch invoice`)
    }
  }

  async function getInvoicesByStatus(status: string): Promise<Invoice[]> {
    if (!isAuthenticated.value) {
      handleApiError(new Error('Not authenticated'), 'Not authenticated')
    }
    if (!status) {
      handleApiError(new Error('Status is required'), 'Status is required')
    }

    try {
      const res = await fetchWithJwt<InvoiceListResponse>('/invoices/status', {
        method: 'GET',
        params: { status },
      })
      return res?.data ?? []
    } catch (err) {
      return handleApiError(err, `Failed to fetch invoices by status`)
    }
  }

  async function getUserInvoices(): Promise<Invoice[]> {
    if (!isAuthenticated.value) {
      handleApiError(new Error('Not authenticated'), 'Not authenticated')
    }

    try {
      const res = await fetchWithJwt<InvoiceListResponse>('/invoices/user', {
        method: 'GET',
      })
      return res?.data ?? []
    } catch (err) {
      return handleApiError(err, 'Failed to fetch user invoices')
    }
  }

  async function getInvoicesBatch(publicIds: string[]): Promise<Invoice[]> {
    if (!Array.isArray(publicIds) || publicIds.length === 0) return []
    const results = await Promise.allSettled(publicIds.map((id) => getInvoiceById(id)))
    return results
      .filter((r): r is PromiseFulfilledResult<Invoice> => r.status === 'fulfilled')
      .map((r) => r.value)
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

    // Auth-proxy (readonly)
    isAuthenticated,
  }
}

/**
 * ====== useFullInvoiceApi (backwards compatibility) ======
 * High-level alias wrapper
 */
export function useFullInvoiceApi() {
  const api = useInvoiceApi()
  return {
    ...api,
    fetchInvoicesByStatus: api.getInvoicesByStatus,
    fetchUserInvoices: api.getUserInvoices,
  }
}
