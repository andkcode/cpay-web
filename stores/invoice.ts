// stores/invoice.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useRuntimeConfig } from '#app'
import { useAuthApi } from '~/composables/useAuthApi'

/**
 * Типы данных для Invoice API.
 * Совместимы с backend (Spring Boot).
 */
export interface InvoiceRequest {
  amount: string
  currency: string
  description?: string
  receiverId?: string
}

export interface InvoiceResponse {
  id: string
  publicId: string
  status: 'ACTIVE' | 'PAID' | 'CANCELLED' | 'EXPIRED'
  amount: string
  currency: string
  description?: string
  createdAt: string
  updatedAt?: string
  senderId?: string
  receiverId?: string
}

/**
 * Pinia Store для управления инвойсами
 * ⚠️ Безопасность:
 * - Не хранит токены, seed, приватные данные.
 * - Все запросы идут через HttpOnly cookie.
 * - Не использовать localStorage (XSS-уязвимо).
 */
export const useInvoiceStore = defineStore('invoice', () => {
  const config = useRuntimeConfig()
  const { detectTelegramUser, issueSecureJwt, fetchWithJwt } = useAuthApi()

  // --- State ---
  const invoices = ref<InvoiceResponse[]>([])
  const selectedInvoice = ref<InvoiceResponse | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // --- Getters ---
  const activeInvoices = computed(() =>
    invoices.value.filter((i) => i.status === 'ACTIVE')
  )
  const paidInvoices = computed(() =>
    invoices.value.filter((i) => i.status === 'PAID')
  )
  const hasError = computed(() => !!error.value)

  // --- Helper: гарантированная авторизация перед запросом ---
  const ensureAuth = async () => {
    await detectTelegramUser()
    await issueSecureJwt()
  }

  // --- Actions ---
  const createInvoice = async (payload: InvoiceRequest) => {
    loading.value = true
    error.value = null
    try {
      await ensureAuth()
      const res = await $fetch<InvoiceResponse>(
        `${config.public.apiBase}/api/v1/invoices/create`,
        {
          method: 'POST',
          body: payload,
        }
      )
      invoices.value.push(res)
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to create invoice'
      throw err
    } finally {
      loading.value = false
    }
  }

  const activateInvoice = async (publicId: string) => {
    loading.value = true
    error.value = null
    try {
      await ensureAuth()
      const res = await $fetch<InvoiceResponse>(
        `${config.public.apiBase}/api/v1/invoices/activate?publicId=${publicId}`,
        { method: 'POST' }
      )
      const idx = invoices.value.findIndex((i) => i.publicId === publicId)
      if (idx !== -1) invoices.value[idx] = res
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to activate invoice'
      throw err
    } finally {
      loading.value = false
    }
  }

  const cancelInvoice = async (publicId: string) => {
    loading.value = true
    error.value = null
    try {
      await ensureAuth()
      const res = await $fetch<InvoiceResponse>(
        `${config.public.apiBase}/api/v1/invoices/cancel?publicId=${publicId}`,
        { method: 'POST' }
      )
      const idx = invoices.value.findIndex((i) => i.publicId === publicId)
      if (idx !== -1) invoices.value[idx] = res
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to cancel invoice'
      throw err
    } finally {
      loading.value = false
    }
  }

  const getInvoiceById = async (publicId: string) => {
    loading.value = true
    error.value = null
    try {
      await ensureAuth()
      const res = await $fetch<InvoiceResponse>(
        `${config.public.apiBase}/api/v1/invoices/${publicId}`,
        { method: 'GET' }
      )
      selectedInvoice.value = res
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to fetch invoice'
      throw err
    } finally {
      loading.value = false
    }
  }

  const getInvoicesByStatus = async (status: string) => {
    loading.value = true
    error.value = null
    try {
      await ensureAuth()
      const res = await $fetch<InvoiceResponse[]>(
        `${config.public.apiBase}/api/v1/invoices/status?status=${status}`,
        { method: 'GET' }
      )
      invoices.value = res
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to fetch invoices by status'
      throw err
    } finally {
      loading.value = false
    }
  }

  const getUserInvoices = async () => {
    loading.value = true
    error.value = null
    try {
      await ensureAuth()
      const res = await $fetch<InvoiceResponse[]>(
        `${config.public.apiBase}/api/v1/invoices/user`,
        { method: 'GET' }
      )
      invoices.value = res
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to fetch user invoices'
      throw err
    } finally {
      loading.value = false
    }
  }

  const resetState = () => {
    invoices.value = []
    selectedInvoice.value = null
    loading.value = false
    error.value = null
  }

  return {
    // state
    invoices,
    selectedInvoice,
    loading,
    error,

    // getters
    activeInvoices,
    paidInvoices,
    hasError,

    // actions
    createInvoice,
    activateInvoice,
    cancelInvoice,
    getInvoiceById,
    getInvoicesByStatus,
    getUserInvoices,
    resetState,
  }
})
