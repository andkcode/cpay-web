// composables/useHistoryApi.ts
import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'

/**
 * Thin API wrapper that uses useAuthApi.fetchWithJwt (handles refresh & retries)
 * Keeps all networking concerns here so store stays pure.
 */

export function useHistoryApi() {
  const config = useRuntimeConfig()
  const { fetchWithJwt } = useAuthApi()

  const unwrap = <T>(res: any): T => {
    // fetchWithJwt returns BaseResponse<T>
    if (!res) throw new Error('Empty response')
    if (res?.data === undefined) {
      // some endpoints might return array directly
      return res as T
    }
    return res.data as T
  }

  async function getBalances() {
    const res = await fetchWithJwt<import('@/stores/useHistoryStore').Balance[]>(`/balances`)
    return unwrap<import('@/stores/useHistoryStore').Balance[]>(res)
  }

  async function getUserDeposits(status?: string, token?: string) {
    const params: Record<string, any> = {}
    if (status) params.status = status
    if (token) params.token = token
    const qs = Object.keys(params).length ? '?' + new URLSearchParams(params).toString() : ''
    const res = await fetchWithJwt<import('@/stores/useHistoryStore').DepositItem[]>(`/deposits/user${qs}`)
    return unwrap<import('@/stores/useHistoryStore').DepositItem[]>(res)
  }

  async function getUserWithdrawals(status?: string, token?: string) {
    const params: Record<string, any> = {}
    if (status) params.status = status
    if (token) params.token = token
    const qs = Object.keys(params).length ? '?' + new URLSearchParams(params).toString() : ''
    const res = await fetchWithJwt<import('@/stores/useHistoryStore').DepositItem[]>(`/withdrawals/user${qs}`)
    return unwrap<import('@/stores/useHistoryStore').DepositItem[]>(res)
  }

  async function getDepositById(id: number) {
    const res = await fetchWithJwt<import('@/stores/useHistoryStore').DepositItem[]>(`/deposits/${id}`)
    return unwrap<import('@/stores/useHistoryStore').DepositItem>(res)
  }

  async function getWithdrawalById(id: number) {
    const res = await fetchWithJwt<import('@/stores/useHistoryStore').DepositItem[]>(`/withdrawals/${id}`)
    return unwrap<import('@/stores/useHistoryStore').DepositItem>(res)
  }

  return {
    getBalances,
    getUserDeposits,
    getUserWithdrawals,
    getDepositById,
    getWithdrawalById,
  }
}
