// stores/check.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useRuntimeConfig } from '#app'
import { useAuthApi } from '~/composables/useAuthApi'

/**
 * Типы ответов и запросов для Check API
 * Эти интерфейсы должны совпадать с DTO на Spring Boot backend
 */
export interface CheckRequest {
  amount: string
  currency: string
  receiverId?: string
}

export interface CheckResponse {
  id: string
  publicId: string
  status: 'ACTIVE' | 'CANCELLED' | 'COMPLETED' | 'EXPIRED'
  amount: string
  currency: string
  createdAt: string
  updatedAt?: string
  senderId?: string
  receiverId?: string
}

/**
 * Store для управления чеками (create, activate, cancel, fetch)
 * ⚠️ Безопасность:
 * - Не хранит приватные данные, seed или токены.
 * - Авторизация через HttpOnly cookie.
 * - Не использовать localStorage/sessionStorage (XSS-уязвимо).
 */
export const useCheckStore = defineStore('check', () => {
  // --- Runtime config и Auth ---
  const config = useRuntimeConfig()
  const { issueSecureJwt, detectTelegramUser, fetchWithJwt } = useAuthApi()

  // --- State ---
  const checks = ref<CheckResponse[]>([])
  const selectedCheck = ref<CheckResponse | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // --- Getters (derived state) ---
  const activeChecks = computed(() =>
    checks.value.filter((c) => c.status === 'ACTIVE')
  )

  const completedChecks = computed(() =>
    checks.value.filter((c) => c.status === 'COMPLETED')
  )

  const hasError = computed(() => !!error.value)

  // --- Internal helper: безопасный fetch ---
  const authedFetch = async <T>(url: string, options?: RequestInit): Promise<T> => {
    try {
      await detectTelegramUser() // гарантируем Telegram user
      await issueSecureJwt() // гарантируем действующий JWT в HttpOnly cookie
      const response = await fetchWithJwt<T>(url)
      return response
    } catch (err: any) {
      console.error('[CheckStore] Auth or fetch error:', err)
      throw new Error('Authorization or network issue')
    }
  }

  // --- Actions (API + бизнес-логика) ---
  const createCheck = async (payload: CheckRequest) => {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<CheckResponse>(`${config.public.apiBase}/api/v1/checks/create`, {
        method: 'POST',
        body: payload,
      })
      checks.value.push(res)
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to create check'
      throw err
    } finally {
      loading.value = false
    }
  }

  const activateCheck = async (publicId: string) => {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<CheckResponse>(
        `${config.public.apiBase}/api/v1/checks/activate?publicId=${publicId}`,
        { method: 'POST' }
      )
      // обновляем в state
      const idx = checks.value.findIndex((c) => c.publicId === publicId)
      if (idx !== -1) checks.value[idx] = res
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to activate check'
      throw err
    } finally {
      loading.value = false
    }
  }

  const cancelCheck = async (publicId: string) => {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<CheckResponse>(
        `${config.public.apiBase}/api/v1/checks/cancel?publicId=${publicId}`,
        { method: 'POST' }
      )
      const idx = checks.value.findIndex((c) => c.publicId === publicId)
      if (idx !== -1) checks.value[idx] = res
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to cancel check'
      throw err
    } finally {
      loading.value = false
    }
  }

  const getCheckById = async (publicId: string) => {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<CheckResponse>(
        `${config.public.apiBase}/api/v1/checks/${publicId}`,
        { method: 'GET' }
      )
      selectedCheck.value = res
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to load check'
      throw err
    } finally {
      loading.value = false
    }
  }

  const getChecksByStatus = async (status: string) => {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<CheckResponse[]>(
        `${config.public.apiBase}/api/v1/checks/status?status=${status}`,
        { method: 'GET' }
      )
      checks.value = res
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to load checks'
      throw err
    } finally {
      loading.value = false
    }
  }

  const getUserChecks = async () => {
    loading.value = true
    error.value = null
    try {
      const res = await $fetch<CheckResponse[]>(
        `${config.public.apiBase}/api/v1/checks/user`,
        { method: 'GET' }
      )
      checks.value = res
      return res
    } catch (err: any) {
      error.value = err.message ?? 'Failed to load user checks'
      throw err
    } finally {
      loading.value = false
    }
  }

  // --- SSR-safe reset ---
  const resetState = () => {
    checks.value = []
    selectedCheck.value = null
    loading.value = false
    error.value = null
  }

  return {
    // state
    checks,
    selectedCheck,
    loading,
    error,

    // getters
    activeChecks,
    completedChecks,
    hasError,

    // actions
    createCheck,
    activateCheck,
    cancelCheck,
    getCheckById,
    getChecksByStatus,
    getUserChecks,
    resetState,
  }
})
