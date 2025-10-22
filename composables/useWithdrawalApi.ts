// composables/useWithdrawalApi.ts
import { computed } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'

/**
 * ====== API Response Types ======
 */
interface WithdrawalResponse {
  amount: string
  chain: string
  createdAt: string
  destinationAddress: string
  id: number
  status: string
  telegramId: number
  token: string
  txHash: string
}

interface BaseResponse<T = any> {
  status: string
  data?: T
  message?: string
}

interface WithdrawalCreateResponse {
  status: string
  data: WithdrawalResponse
  message?: string
}

interface WithdrawalListResponse {
  status: string
  data: WithdrawalResponse[]
  message?: string
}

/**
 * ====== Helper Error Types & Utils ======
 */
class ApiError extends Error {
  public status?: string
  public code?: string | number | undefined
  public original?: unknown

  constructor(message: string, opts?: { status?: string; code?: string | number; original?: unknown }) {
    super(message)
    this.name = 'ApiError'
    this.status = opts?.status
    this.code = opts?.code
    this.original = opts?.original
  }
}

/**
 * Centralized API error handler used by this composable.
 * It normalizes different error shapes to ApiError.
 */
function handleApiError(err: unknown, fallbackMessage = 'API request failed'): never {
  // try to pull message/status from common shapes (fetch, axios, etc.)
  const anyErr = err as any
  const message =
    anyErr?.message ??
    anyErr?.response?.data?.message ??
    anyErr?.response?.data?.error ??
    anyErr?.response?.statusText ??
    fallbackMessage

  const status = anyErr?.response?.data?.status ?? anyErr?.response?.status ?? undefined

  throw new ApiError(message, { status, original: err })
}

/**
 * ====== useWithdrawalApi Composable ======
 * Low-level API wrapper for withdrawal-related endpoints
 * Works with useAuthApi for JWT handling
 * Does NOT manage state
 */
export function useWithdrawalApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  const authOk = computed(() => !!isAuthenticated.value)

  /**
   * Create a new withdrawal
   * NOTE: original signature uses amount: string (kept intentionally to preserve names & types)
   */
  async function createWithdrawal(
    tokenSymbol: string,
    chainName: string,
    amount: string,
    toAddress: string
  ): Promise<WithdrawalResponse> {
    if (!authOk.value) {
      throw new ApiError('Not authenticated')
    }

    if (!tokenSymbol || !chainName || !amount || !toAddress) {
      throw new ApiError('Missing required fields')
    }

    try {
      const response = await fetchWithJwt<WithdrawalCreateResponse>('/withdrawals/create', {
        method: 'POST',
        body: { tokenSymbol, chainName, amount, toAddress },
      })

      if (!response || response.status !== 'success' || !response.data) {
        throw new ApiError(response?.message || 'Failed to create withdrawal', {
          status: response?.status,
          original: response,
        })
      }

      return response.data
    } catch (err: unknown) {
      handleApiError(err, 'Withdrawal creation failed')
    }
  }

  /**
   * Get a specific withdrawal by ID
   */
  async function getWithdrawalById(id: number): Promise<WithdrawalResponse> {
    if (!authOk.value) {
      throw new ApiError('Not authenticated')
    }

    if (!id && id !== 0) {
      throw new ApiError('Withdrawal ID is required')
    }

    try {
      const response = await fetchWithJwt<BaseResponse<WithdrawalResponse>>(`/withdrawals/${id}`, {
        method: 'GET',
      })

      if (!response || response.status !== 'success' || !response.data) {
        throw new ApiError(response?.message || 'Withdrawal not found', { status: response?.status, original: response })
      }

      return response.data
    } catch (err: unknown) {
      handleApiError(err, `Failed to fetch withdrawal id=${id}`)
    }
  }

  /**
   * Get all withdrawals for the current user
   * Optionally filter by status or token
   */
  async function getUserWithdrawals(params?: { status?: string; token?: string }): Promise<WithdrawalResponse[]> {
    if (!authOk.value) {
      throw new ApiError('Not authenticated')
    }

    try {
      const response = await fetchWithJwt<WithdrawalListResponse>('/withdrawals/user', {
        method: 'GET',
        params,
      })

      // return empty array gracefully if API returns no data
      return response?.data ?? []
    } catch (err: unknown) {
      handleApiError(err, 'Failed to fetch user withdrawals')
    }
  }

  return {
    createWithdrawal,
    getWithdrawalById,
    getUserWithdrawals,
    isAuthenticated, // original export preserved
  }
}

/**
 * ====== useFullWithdrawalApi Composable ======
 * High-level wrapper for backward compatibility or extra logic in the future
 */
export function useFullWithdrawalApi() {
  const api = useWithdrawalApi()

  return {
    ...api,
    // alias if needed for consistency
    fetchUserWithdrawals: api.getUserWithdrawals,
  }
}
