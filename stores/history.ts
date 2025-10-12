// stores/history.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useRuntimeConfig } from '#app'
import type { Ref } from 'vue'
import { useAuthApi } from '~/composables/useAuthApi'

/**
 * History store — отвечает за депозиты/выводы пользователя.
 *
 * Security notes:
 * - Никогда не хранит приватные ключи, seed-фразы или токены в localStorage/sessionStorage.
 * - Аутентификация полагается на HttpOnly cookie, выставляемые backend (Spring Boot).
 *   Это снижает риск утечки токена через XSS. Однако защита от XSS всё равно важна —
 *   не вставляйте ненадёжный HTML в UI и используйте Content Security Policy (CSP).
 *
 * SSR notes:
 * - Store совместим с SSR. Некоторые действия могут требовать наличия cookie (серверная сторона),
 *   или Telegram WebApp (client-only). Методы безопасно проверяют окружение.
 */

/* ============================
   Types / Interfaces
   ============================ */

/** Структура элемента депозита */
export interface DepositItem {
  id: number
  amount: number
  token: string
  chainName: string
  status: 'pending' | 'confirmed' | 'failed' | string
  createdAt: string // ISO timestamp
  depositAddress: string
}

/** Структура элемента вывода */
export interface WithdrawalItem {
  id: number
  amount: number
  token: string
  chainName: string
  status: 'pending' | 'processed' | 'failed' | string
  createdAt: string // ISO timestamp
  destinationAddress: string
}

/** Универсальная пагинация (типизированная) */
export interface PaginatedResponse<T> {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

/** Параметры фильтрации/пагинации */
export interface HistoryQueryParams {
  page?: number
  size?: number
  status?: string
  token?: string
  sort?: string // e.g. '-createdAt' or 'createdAt'
}

/** Ошибка API (тип для ошибок от backend) */
export interface ApiError {
  message: string
  code?: string
  details?: Record<string, any>
}

/* ============================
   Store
   ============================ */

export const useHistoryStore = defineStore('history', () => {
  const config = useRuntimeConfig()
  const auth = useAuthApi() // используем только ваш composable для авторизации

  // --- State (только данные) ---
  const deposits: Ref<DepositItem[]> = ref([])
  const withdrawals: Ref<WithdrawalItem[]> = ref([])

  // Pagination state
  const depositsMeta = ref<{
    page: number
    size: number
    totalItems: number
    totalPages: number
  }>({ page: 1, size: 20, totalItems: 0, totalPages: 0 })

  const withdrawalsMeta = ref({ page: 1, size: 20, totalItems: 0, totalPages: 0 })

  // Loading / error flags
  const loadingDeposits = ref(false)
  const loadingWithdrawals = ref(false)
  const lastError = ref<ApiError | null>(null)

  // Local filter state (kept minimal — can be set/reset from UI)
  const depositsFilter = ref<{ status?: string; token?: string }>({})
  const withdrawalsFilter = ref<{ status?: string; token?: string }>({})

  /* ============================
     Getters (derived state)
     ============================ */
  const depositCount = computed(() => deposits.value.length)
  const withdrawalCount = computed(() => withdrawals.value.length)

  const isDepositsEmpty = computed(() => depositCount.value === 0)
  const isWithdrawalsEmpty = computed(() => withdrawalCount.value === 0)

  // Useful derived data: latest deposit/withdrawal
  const latestDeposit = computed(() => {
    if (!deposits.value.length) return null
    // assumes createdAt ISO strings; newest first
    return [...deposits.value].sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1))[0]
  })

  const latestWithdrawal = computed(() => {
    if (!withdrawals.value.length) return null
    return [...withdrawals.value].sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1))[0]
  })

  /* ============================
     Helpers
     ============================ */
  const apiBase = config.public?.apiBase ?? ''

  function buildQueryString(params?: Record<string, string | number | undefined>): string {
    if (!params) return ''
    const qp = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&')
    return qp ? `?${qp}` : ''
  }

  /**
   * Low-level wrapper that uses ваш useAuthApi.fetchWithJwt — таким образом
   * аутентификация всегда проходит через HttpOnly cookie / backend.
   *
   * ВАЖНО: не хранить полученные токены в localStorage/sessionStorage.
   */
  async function safeFetch<T>(endpoint: string): Promise<T> {
    // Note: fetchWithJwt вызывает authStore.fetchWithAuth (через ваш composable)
    // Это позволяет использовать cookie как токен (HttpOnly) и backend-логику.
    try {
      // В SSR окружении backend может иметь доступ к куки и обработать запрос успешно.
      // Если ваш backend требует клиентской инициализации WebApp -> убедитесь, что
      // соответствующие endpoints доступны и с сервера.
      const resp = await auth.fetchWithJwt<T>(endpoint)
      lastError.value = null
      return resp
    } catch (err: any) {
      // Стандартизируем ошибку в ApiError
      const apiError: ApiError = {
        message: (err?.message as string) ?? 'Unknown error',
        details: err?.data ?? undefined,
        code: err?.status?.toString?.() ?? undefined,
      }
      lastError.value = apiError
      // Re-throw for callers if they want to handle
      throw apiError
    }
  }

  /* ============================
     Actions (business logic)
     ============================ */

  /**
   * Загрузить страницу депозитов пользователя
   * @param params HistoryQueryParams
   */
  async function loadDeposits(params: HistoryQueryParams = {}): Promise<PaginatedResponse<DepositItem>> {
    loadingDeposits.value = true
    try {
      // merge with local filter defaults
      const merged = {
        page: params.page ?? depositsMeta.value.page,
        size: params.size ?? depositsMeta.value.size,
        status: params.status ?? depositsFilter.value.status,
        token: params.token ?? depositsFilter.value.token,
        sort: params.sort,
      }

      const qs = buildQueryString({
        page: merged.page,
        size: merged.size,
        status: merged.status,
        token: merged.token,
        sort: merged.sort,
      })

      const endpoint = `d${config.public.apiBase}/deposits/user${qs}`

      const data = await safeFetch<PaginatedResponse<DepositItem>>(endpoint)

      // replace local state with returned items (server is source of truth)
      deposits.value = data.items ?? []
      depositsMeta.value.page = data.page ?? merged.page ?? 1
      depositsMeta.value.size = data.size ?? merged.size ?? 20
      depositsMeta.value.totalItems = data.totalItems ?? data.items.length ?? 0
      depositsMeta.value.totalPages = data.totalPages ?? Math.ceil((data.totalItems ?? 0) / (data.size ?? 1))

      return data
    } finally {
      loadingDeposits.value = false
    }
  }

  /**
   * Загрузить страницу выводов пользователя
   */
  async function loadWithdrawals(params: HistoryQueryParams = {}): Promise<PaginatedResponse<WithdrawalItem>> {
    loadingWithdrawals.value = true
    try {
      const merged = {
        page: params.page ?? withdrawalsMeta.value.page,
        size: params.size ?? withdrawalsMeta.value.size,
        status: params.status ?? withdrawalsFilter.value.status,
        token: params.token ?? withdrawalsFilter.value.token,
        sort: params.sort,
      }

      const qs = buildQueryString({
        page: merged.page,
        size: merged.size,
        status: merged.status,
        token: merged.token,
        sort: merged.sort,
      })

      const endpoint = `d${config.public.apiBase}/withdrawals/user${qs}`

      const data = await safeFetch<PaginatedResponse<WithdrawalItem>>(endpoint)

      withdrawals.value = data.items ?? []
      withdrawalsMeta.value.page = data.page ?? merged.page ?? 1
      withdrawalsMeta.value.size = data.size ?? merged.size ?? 20
      withdrawalsMeta.value.totalItems = data.totalItems ?? data.items.length ?? 0
      withdrawalsMeta.value.totalPages = data.totalPages ?? Math.ceil((data.totalItems ?? 0) / (data.size ?? 1))

      return data
    } finally {
      loadingWithdrawals.value = false
    }
  }

  /**
   * Получить детально депозит по id
   */
  async function fetchDepositById(id: number): Promise<DepositItem> {
    if (!id || Number.isNaN(Number(id))) {
      throw { message: 'Invalid deposit id' }
    }
    const endpoint = `d${config.public.apiBase}/deposits/${id}`
    return safeFetch<DepositItem>(endpoint)
  }

  /**
   * Получить детально вывод по id
   */
  async function fetchWithdrawalById(id: number): Promise<WithdrawalItem> {
    if (!id || Number.isNaN(Number(id))) {
      throw { message: 'Invalid withdrawal id' }
    }
    const endpoint = `d${config.public.apiBase}/withdrawals/${id}`
    return safeFetch<WithdrawalItem>(endpoint)
  }

  /**
   * Установить фильтры локально (не вызывает загрузку автоматически)
   */
  function setDepositsFilter(filter: { status?: string; token?: string }) {
    depositsFilter.value = { ...depositsFilter.value, ...filter }
  }

  function setWithdrawalsFilter(filter: { status?: string; token?: string }) {
    withdrawalsFilter.value = { ...withdrawalsFilter.value, ...filter }
  }

  /**
   * Полная очистка истории в client-side (не трогает backend)
   * Используйте осторожно: это только локальный reset.
   */
  function clearLocalHistory() {
    deposits.value = []
    withdrawals.value = []
    depositsMeta.value = { page: 1, size: 20, totalItems: 0, totalPages: 0 }
    withdrawalsMeta.value = { page: 1, size: 20, totalItems: 0, totalPages: 0 }
    depositsFilter.value = {}
    withdrawalsFilter.value = {}
    lastError.value = null
  }

  /* ============================
     Return — публичный API store
     ============================ */
  return {
    // state
    deposits,
    withdrawals,
    depositsMeta,
    withdrawalsMeta,
    loadingDeposits,
    loadingWithdrawals,
    lastError,
    depositsFilter,
    withdrawalsFilter,

    // getters (computed)
    depositCount,
    withdrawalCount,
    isDepositsEmpty,
    isWithdrawalsEmpty,
    latestDeposit,
    latestWithdrawal,

    // actions
    loadDeposits,
    loadWithdrawals,
    fetchDepositById,
    fetchWithdrawalById,
    setDepositsFilter,
    setWithdrawalsFilter,
    clearLocalHistory,
  }
})
