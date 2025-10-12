// composables/useInvoiceApi.ts
/**
 * Thin wrapper composable around useAuthApi.fetchWithJwt.
 * Предназначен для тех мест, где нужен только "чистый" API (без state).
 *
 * Этот файл — опционален: основная логика уже находится в store.
 * Но он удобно инкапсулирует сетевые вызовы и может быть переиспользован
 * в server-side tasks или standalone scripts.
 */

import { useRuntimeConfig } from '#app'
import { useAuthApi } from '@/composables/useAuthApi'
import type { InvoiceRequest, InvoiceResponse } from '~/types/invoice'

export function useInvoiceApi() {
  const config = useRuntimeConfig()
  const authApi = useAuthApi()

  const base = config.public.apiBase

  const createInvoice = (payload: InvoiceRequest) =>
    authApi.fetchWithJwt<InvoiceResponse>('/invoices/create', {
      method: 'POST',
      body: payload,
    })

  const activateInvoice = (publicId: string) =>
    authApi.fetchWithJwt<InvoiceResponse>(`/invoices/activate?publicId=${encodeURIComponent(publicId)}`, {
      method: 'POST',
    })

  const cancelInvoice = (publicId: string) =>
    authApi.fetchWithJwt<InvoiceResponse>(`/invoices/cancel?publicId=${encodeURIComponent(publicId)}`, {
      method: 'POST',
    })

  const getInvoiceById = (publicId: string) =>
    authApi.fetchWithJwt<InvoiceResponse>(`/invoices/${encodeURIComponent(publicId)}`, { method: 'GET' })

  const getInvoicesByStatus = (status: string) =>
    authApi.fetchWithJwt<InvoiceResponse[]>(`/invoices/status?status=${encodeURIComponent(status)}`, { method: 'GET' })

  const getUserInvoices = () =>
    authApi.fetchWithJwt<InvoiceResponse[]>('/invoices/user', { method: 'GET' })

  return {
    createInvoice,
    activateInvoice,
    cancelInvoice,
    getInvoiceById,
    getInvoicesByStatus,
    getUserInvoices,
  }
}
