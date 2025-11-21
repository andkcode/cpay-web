// composables/useCheckApi.ts
import { ref } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'

/**
 * ====== Inline Types ======
 * (Имена типов/интерфейсов сохранены)
 */
export interface Check {
  id: number
  publicId: string
  token: string
  activatedByTelegramId: number
  activatedByUsername: string
  amount: number
  note: string
  createdAt: string
  creatorTelegramId: number
  creatorTelegramUsername: string
  expiresAt: string
  statusCheck: string
}

export interface CheckPayload {
  amount: number
  tokenSymbol: string
  note: string
  [key: string]: any
}

interface CheckSingleResponse {
  status: string
  data: Check
  message?: string
}

interface CheckListResponse {
  status: string
  data: Check[]
  message?: string
}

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
 * ====== useCheckApi Composable ======
 * Low-level API wrapper for check-related endpoints
 * Uses useAuthApi for JWT handling/refresh.
 * Не управляет хранилищем — store делает это.
 */
export function useCheckApi() {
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
      const res = await fetchWithJwt<TResponse>(path, init ?? {})
      
      // Check if response has error status
      const responseObj = res as unknown as { status?: string; message?: string; data?: TData }
      
      if (responseObj.status === 'error') {
        // Throw the error message from the API response
        throw new Error(responseObj.message || 'API request failed')
      }
      
      const data = responseObj.data
      if (data === undefined || data === null) {
        const message = responseObj.message ?? 'Empty response'
        throw new Error(message)
      }
      return data
    } catch (err: unknown) {
      const msg = normalizeErrorMessage(err, 'API request failed')
      throw new Error(msg)
    } finally {
      localBusy.value = false
    }
  }

  /**
   * Create a new check
   */
  async function createCheck(payload: CheckPayload): Promise<Check> {
    return callApi<CheckSingleResponse, Check>('/checks/create', {
      method: 'POST',
      body: payload,
    })
  }

  /**
   * Activate an existing check
   */
  async function activateCheck(publicId: string): Promise<Check> {
    if (!publicId) throw new Error('Public ID is required')
    return callApi<CheckSingleResponse, Check>('/checks/activate', {
      method: 'POST',
      params: { publicId },
    })
  }

  /**
   * Cancel a check
   */
  async function cancelCheck(publicId: string): Promise<Check> {
    if (!publicId) throw new Error('Public ID is required')
    return callApi<CheckSingleResponse, Check>('/checks/cancel', {
      method: 'POST',
      params: { publicId },
    })
  }

  /**
   * Fetch check by public ID
   */
  async function getCheckById(publicId: string): Promise<Check> {
    if (!publicId) throw new Error('Public ID is required')
    return callApi<CheckSingleResponse, Check>(`/checks/${publicId}`, {
      method: 'GET',
    })
  }

  /**
   * Fetch checks by status
   */
  async function getChecksByStatus(status: string): Promise<Check[]> {
    if (!status) throw new Error('Status is required')
    return callApi<CheckListResponse, Check[]>('/checks/status', {
      method: 'GET',
      params: { status },
    })
  }

  /**
   * Fetch all checks for the current user
   */
  async function getUserChecks(): Promise<Check[]> {
    return callApi<CheckListResponse, Check[]>('/checks/user', {
      method: 'GET',
    })
  }

  return {
    // CRUD-like operations
    createCheck,
    activateCheck,
    cancelCheck,

    // Query methods
    getCheckById,
    getChecksByStatus,
    getUserChecks,

    // Auth helper
    isAuthenticated,

    // internal
    _localBusy: localBusy,
  }
}

/**
 * ====== useFullCheckApi Composable ======
 * Backwards-compatible alias / higher-level wrapper
 */
export function useFullCheckApi() {
  const api = useCheckApi()
  return {
    ...api,
    fetchUserChecks: api.getUserChecks,
  }
}
