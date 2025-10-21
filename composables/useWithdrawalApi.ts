// composables/useWithdrawalApi.ts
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
 * ====== useWithdrawalApi Composable ======
 * Low-level API wrapper for withdrawal-related endpoints
 * Works with useAuthApi for JWT handling
 * Does NOT manage state
 */
export function useWithdrawalApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  /**
   * Create a new withdrawal
   */
  async function createWithdrawal(
    tokenSymbol: string,
    chainName: string,
    amount: string,
    toAddress: string
  ): Promise<WithdrawalResponse> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!tokenSymbol || !chainName || !amount || !toAddress) {
      throw new Error('Missing required fields')
    }

    try {
      const response = await fetchWithJwt<WithdrawalCreateResponse>('/withdrawals/create', {
        method: 'POST',
        body: { tokenSymbol, chainName, amount, toAddress },
      })

      if (response.status !== 'success' || !response.data) {
        throw new Error(response.message || 'Failed to create withdrawal')
      }

      return response.data
    } catch (err: any) {
      console.error('createWithdrawal error:', err)
      throw new Error(err?.message || 'Withdrawal creation failed')
    }
  }

  /**
   * Get a specific withdrawal by ID
   */
  async function getWithdrawalById(id: number): Promise<WithdrawalResponse> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!id) {
      throw new Error('Withdrawal ID is required')
    }

    try {
      const response = await fetchWithJwt<BaseResponse<WithdrawalResponse>>(`/withdrawals/${id}`, {
        method: 'GET',
      })

      if (response.status !== 'success' || !response.data) {
        throw new Error(response.message || 'Withdrawal not found')
      }

      return response.data
    } catch (err: any) {
      console.error(`getWithdrawalById(${id}) error:`, err)
      throw new Error(err?.message || 'Failed to fetch withdrawal')
    }
  }

  /**
   * Get all withdrawals for the current user
   * Optionally filter by status or token
   */
  async function getUserWithdrawals(
    params?: { status?: string; token?: string }
  ): Promise<WithdrawalResponse[]> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetchWithJwt<WithdrawalListResponse>('/withdrawals/user', {
        method: 'GET',
        params,
      })

      return response?.data ?? []
    } catch (err: any) {
      console.error('getUserWithdrawals error:', err)
      throw new Error(err?.message || 'Failed to fetch user withdrawals')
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
