// composables/useInvoiceApi.ts
import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'
import type { InvoiceRequest, InvoiceResponse } from '~/types/invoice'

export function useInvoiceApi() {
  const config = useRuntimeConfig()
  const { getToken, issueSecureJwt } = useAuthApi()

  const getAuthHeaders = async () => {
    let token = getToken()
    if (!token) {
      const issued = await issueSecureJwt()
      token = issued.bearer
    }
    return { Authorization: `Bearer ${token}` }
  }

  const createInvoice = async (payload: InvoiceRequest) => {
    return await $fetch<InvoiceResponse>(
      `${config.public.apiBase}/invoices/create`,
      {
        method: 'POST',
        body: payload,
        headers: await getAuthHeaders(),
      }
    )
  }

  const activateInvoice = async (publicId: string) => {
    return await $fetch<InvoiceResponse>(
      `${config.public.apiBase}/invoices/activate?publicId=${publicId}`,
      {
        method: 'POST',
        headers: await getAuthHeaders(),
      }
    )
  }

  const cancelInvoice = async (publicId: string) => {
    return await $fetch<InvoiceResponse>(
      `${config.public.apiBase}/invoices/cancel?publicId=${publicId}`,
      {
        method: 'POST',
        headers: await getAuthHeaders(),
      }
    )
  }

  const getInvoiceById = async (publicId: string) => {
    return await $fetch<InvoiceResponse>(
      `${config.public.apiBase}/invoices/${publicId}`,
      {
        method: 'GET',
        headers: await getAuthHeaders(),
      }
    )
  }

  const getInvoicesByStatus = async (status: string) => {
    return await $fetch<InvoiceResponse[]>(
      `${config.public.apiBase}/invoices/status?status=${status}`,
      {
        method: 'GET',
        headers: await getAuthHeaders(),
      }
    )
  }

  const getUserInvoices = async () => {
    return await $fetch<InvoiceResponse[]>(
      `${config.public.apiBase}/invoices/user`,
      {
        method: 'GET',
        headers: await getAuthHeaders(),
      }
    )
  }

  return {
    createInvoice,
    activateInvoice,
    cancelInvoice,
    getInvoiceById,
    getInvoicesByStatus,
    getUserInvoices,
  }
}
