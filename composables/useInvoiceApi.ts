import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'
import type { InvoiceRequest, InvoiceResponse } from '~/types/invoice'

export function useInvoiceApi() {
  const config = useRuntimeConfig()
  const { getToken } = useAuthApi()

  const fetchWithAuth = async <T = any>(url: string, options: RequestInit = {}): Promise<{ status: string; data?: T; message?: string }> => {
    try {
      const token = getToken()
      if (!token) throw new Error('JWT token not available')

      return await $fetch(url, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      })
    } catch (err: any) {
      console.error('API fetch error:', err)
      return { status: 'error', message: err.message || 'API request failed' }
    }
  }

  const createInvoice = async (payload: InvoiceRequest) => {
    return fetchWithAuth<InvoiceResponse>(`${config.public.apiBase}/invoices/create`, {
      method: 'POST',
      body: payload,
    })
  }

  const activateInvoice = async (publicId: string) => {
    return fetchWithAuth<InvoiceResponse>(`${config.public.apiBase}/invoices/activate?publicId=${publicId}`, {
      method: 'POST',
    })
  }

  const cancelInvoice = async (publicId: string) => {
    return fetchWithAuth<InvoiceResponse>(`${config.public.apiBase}/invoices/cancel?publicId=${publicId}`, {
      method: 'POST',
    })
  }

  const getInvoiceById = async (publicId: string) => {
    return fetchWithAuth<InvoiceResponse>(`${config.public.apiBase}/invoices/${publicId}`, {
      method: 'GET',
    })
  }

  const getInvoicesByStatus = async (status: string) => {
    return fetchWithAuth<InvoiceResponse[]>(`${config.public.apiBase}/invoices/status?status=${status}`, {
      method: 'GET',
    })
  }

  const getUserInvoices = async () => {
    return fetchWithAuth<InvoiceResponse[]>(`${config.public.apiBase}/invoices/user`, {
      method: 'GET',
    })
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
