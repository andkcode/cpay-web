// composables/useInvoiceApi.ts
import { storeToRefs } from 'pinia'
import { useInvoiceStore } from '~/stores/invoice'
import { useAuthApi } from '~/composables/useAuthApi'
import type { InvoiceRequest, InvoiceResponse } from '~/stores/invoice'

/**
 * Composable для Invoice API.
 * Работает через Pinia store и useAuthApi.
 *
 * ⚠️ Безопасность:
 * - Не хранит токены в localStorage.
 * - Авторизация через HttpOnly cookie.
 * - SSR-friendly.
 */
export function useInvoiceApi() {
  const invoiceStore = useInvoiceStore()
  const {
    createInvoice,
    activateInvoice,
    cancelInvoice,
    getInvoiceById,
    getInvoicesByStatus,
    getUserInvoices,
  } = invoiceStore

  const {
    invoices,
    selectedInvoice,
    loading,
    error,
    activeInvoices,
    paidInvoices,
  } = storeToRefs(invoiceStore)

  const { detectTelegramUser, issueSecureJwt } = useAuthApi()

  /** Авторизация перед запросами */
  const ensureAuth = async () => {
    await detectTelegramUser()
    await issueSecureJwt()
  }

  const create = async (payload: InvoiceRequest): Promise<InvoiceResponse> => {
    await ensureAuth()
    return await createInvoice(payload)
  }

  const activate = async (publicId: string): Promise<InvoiceResponse> => {
    await ensureAuth()
    return await activateInvoice(publicId)
  }

  const cancel = async (publicId: string): Promise<InvoiceResponse> => {
    await ensureAuth()
    return await cancelInvoice(publicId)
  }

  const getById = async (publicId: string): Promise<InvoiceResponse> => {
    await ensureAuth()
    return await getInvoiceById(publicId)
  }

  const getUser = async (): Promise<InvoiceResponse[]> => {
    await ensureAuth()
    return await getUserInvoices()
  }

  const getByStatus = async (status: string): Promise<InvoiceResponse[]> => {
    await ensureAuth()
    return await getInvoicesByStatus(status)
  }

  return {
    // state refs
    invoices,
    selectedInvoice,
    loading,
    error,
    activeInvoices,
    paidInvoices,

    // actions
    create,
    activate,
    cancel,
    getById,
    getUser,
    getByStatus,
  }
}
