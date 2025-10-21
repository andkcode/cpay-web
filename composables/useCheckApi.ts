// composables/useCheckApi.ts
import { useAuthApi } from '@/composables/useAuthApi'

/**
 * ====== Inline Types ======
 */
export interface Check {
  id: number
  publicId: string
  token: string
  activatedByTelegramId: number
  activatedByUsername: string
  amount: number
  createdAt: string
  creatorTelegramId: number
  expiresAt: string
  statusCheck: string
}

export interface CheckPayload {
  amount: number
  currency: string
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
 * ====== useCheckApi Composable ======
 * Low-level API wrapper for check-related endpoints
 * Uses useAuthApi for JWT handling and refresh
 * Does NOT manage state — store handles it
 * Production-ready and type-safe
 */
export function useCheckApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  /**
   * Create a new check
   */
  async function createCheck(payload: CheckPayload): Promise<Check> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetchWithJwt<CheckSingleResponse>('/checks/create', {
        method: 'POST',
        body: payload,
      })

      if (!response?.data) {
        throw new Error(response?.message || 'Failed to create check')
      }

      return response.data
    } catch (err: any) {
      console.error('createCheck error:', err)
      throw new Error(err?.message || 'Create check failed')
    }
  }

  /**
   * Activate an existing check
   */
  async function activateCheck(publicId: string): Promise<Check> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }
    if (!publicId) {
      throw new Error('Public ID is required')
    }

    try {
      const response = await fetchWithJwt<CheckSingleResponse>('/checks/activate', {
        method: 'POST',
        params: { publicId },
      })

      if (!response?.data) {
        throw new Error(response?.message || 'Failed to activate check')
      }

      return response.data
    } catch (err: any) {
      console.error(`activateCheck(${publicId}) error:`, err)
      throw new Error(err?.message || 'Activate check failed')
    }
  }

  /**
   * Cancel a check
   */
  async function cancelCheck(publicId: string): Promise<Check> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }
    if (!publicId) {
      throw new Error('Public ID is required')
    }

    try {
      const response = await fetchWithJwt<CheckSingleResponse>('/checks/cancel', {
        method: 'POST',
        params: { publicId },
      })

      if (!response?.data) {
        throw new Error(response?.message || 'Failed to cancel check')
      }

      return response.data
    } catch (err: any) {
      console.error(`cancelCheck(${publicId}) error:`, err)
      throw new Error(err?.message || 'Cancel check failed')
    }
  }

  /**
   * Fetch check by public ID
   */
  async function getCheckById(publicId: string): Promise<Check> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }
    if (!publicId) {
      throw new Error('Public ID is required')
    }

    try {
      const response = await fetchWithJwt<CheckSingleResponse>(`/checks/${publicId}`, {
        method: 'GET',
      })

      if (!response?.data) {
        throw new Error(response?.message || 'Check not found')
      }

      return response.data
    } catch (err: any) {
      console.error(`getCheckById(${publicId}) error:`, err)
      throw new Error(err?.message || 'Get check failed')
    }
  }

  /**
   * Fetch checks by status
   */
  async function getChecksByStatus(status: string): Promise<Check[]> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }
    if (!status) {
      throw new Error('Status is required')
    }

    try {
      const response = await fetchWithJwt<CheckListResponse>('/checks/status', {
        method: 'GET',
        params: { status },
      })

      return response?.data ?? []
    } catch (err: any) {
      console.error(`getChecksByStatus(${status}) error:`, err)
      throw new Error(err?.message || 'Get checks by status failed')
    }
  }

  /**
   * Fetch all checks for the current user
   */
  async function getUserChecks(): Promise<Check[]> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetchWithJwt<CheckListResponse>('/checks/user', {
        method: 'GET',
      })

      return response?.data ?? []
    } catch (err: any) {
      console.error('getUserChecks error:', err)
      throw new Error(err?.message || 'Get user checks failed')
    }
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
  }
}

/**
 * ====== useFullCheckApi Composable ======
 * High-level wrapper that can integrate store logic
 * Use this in components for reactive state & caching
 */
export function useFullCheckApi() {
  const api = useCheckApi()

  return {
    ...api,
    // alias for backward compatibility or composition
    fetchUserChecks: api.getUserChecks,
  }
}
