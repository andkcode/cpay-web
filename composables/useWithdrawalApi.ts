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
// Guard to avoid redeclaration during hot reload
if (!(globalThis as any).ApiError) {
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
  (globalThis as any).ApiError = ApiError
}

const ApiError = (globalThis as any).ApiError

/**
 * Centralized API error handler used by this composable.
 * It normalizes different error shapes to ApiError.
 */
function handleApiError(err: unknown, fallbackMessage = 'API request failed'): never {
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

  async function getUserWithdrawals(params?: { status?: string; token?: string }): Promise<WithdrawalResponse[]> {
    if (!authOk.value) {
      throw new ApiError('Not authenticated')
    }

    try {
      const response = await fetchWithJwt<WithdrawalListResponse>('/withdrawals/user', {
        method: 'GET',
        params,
      })

      return response?.data ?? []
    } catch (err: unknown) {
      handleApiError(err, 'Failed to fetch user withdrawals')
    }
  }

  return {
    createWithdrawal,
    getWithdrawalById,
    getUserWithdrawals,
    isAuthenticated,
  }
}

/**
 * ====== useFullWithdrawalApi Composable ======
 */
export function useFullWithdrawalApi() {
  const api = useWithdrawalApi()

  return {
    ...api,
    fetchUserWithdrawals: api.getUserWithdrawals,
  }
}
