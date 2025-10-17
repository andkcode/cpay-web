// composables/useHistoryApi.ts
import { useAuthApi } from '@/composables/useAuthApi'
import type { DepositItem } from '@/stores/useHistoryStore'

/**
 * ====== API Response Types ======
 */
interface HistoryResponse<T> {
  status: string
  data: T
  message?: string
}

/**
 * ====== useHistoryApi Composable ======
 * Low-level API wrapper for deposit/withdrawal history endpoints
 * Works with useAuthApi for JWT handling
 * Does NOT manage state — that’s handled in the store
 */
export function useHistoryApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  /**
   * Build query string from optional params
   */
  function buildQuery(params: Record<string, any>): string {
    const qs = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        qs.append(key, String(value))
      }
    }
    return qs.toString() ? `?${qs.toString()}` : ''
  }

  /**
   * ====== Fetch all user deposits ======
   */
  async function getUserDeposits(status?: string, token?: string): Promise<DepositItem[]> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    try {
      const query = buildQuery({ status, token })
      const response = await fetchWithJwt<HistoryResponse<DepositItem[]>>(`/deposits/user${query}`, {
        method: 'GET',
      })

      return response?.data ?? []
    } catch (err: any) {
      console.error('getUserDeposits error:', err)
      throw new Error(err?.message || 'Failed to fetch user deposits')
    }
  }

  /**
   * ====== Fetch all user withdrawals ======
   */
  async function getUserWithdrawals(status?: string, token?: string): Promise<DepositItem[]> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    try {
      const query = buildQuery({ status, token })
      const response = await fetchWithJwt<HistoryResponse<DepositItem[]>>(`/withdrawals/user${query}`, {
        method: 'GET',
      })

      return response?.data ?? []
    } catch (err: any) {
      console.error('getUserWithdrawals error:', err)
      throw new Error(err?.message || 'Failed to fetch user withdrawals')
    }
  }

  /**
   * ====== Fetch single deposit by ID ======
   */
  async function getDepositById(id: number): Promise<DepositItem> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!id) {
      throw new Error('Deposit ID is required')
    }

    try {
      const response = await fetchWithJwt<HistoryResponse<DepositItem>>(`/deposits/${id}`, {
        method: 'GET',
      })

      return response?.data
    } catch (err: any) {
      console.error(`getDepositById(${id}) error:`, err)
      throw new Error(err?.message || `Failed to fetch deposit with ID ${id}`)
    }
  }

  /**
   * ====== Fetch single withdrawal by ID ======
   */
  async function getWithdrawalById(id: number): Promise<DepositItem> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!id) {
      throw new Error('Withdrawal ID is required')
    }

    try {
      const response = await fetchWithJwt<HistoryResponse<DepositItem>>(`/withdrawals/${id}`, {
        method: 'GET',
      })

      return response?.data
    } catch (err: any) {
      console.error(`getWithdrawalById(${id}) error:`, err)
      throw new Error(err?.message || `Failed to fetch withdrawal with ID ${id}`)
    }
  }

  return {
    // Main API methods
    getUserDeposits,
    getUserWithdrawals,
    getDepositById,
    getWithdrawalById,
    // Auth state
    isAuthenticated,
  }
}

/**
 * ====== useFullHistoryApi Composable ======
 * High-level wrapper for potential future store integration
 * Use this in components for automatic state management
 */
export function useFullHistoryApi() {
  const api = useHistoryApi()

  return {
    ...api,
    // Potential aliases for backward compatibility
    fetchUserDeposits: api.getUserDeposits,
    fetchUserWithdrawals: api.getUserWithdrawals,
  }
}
