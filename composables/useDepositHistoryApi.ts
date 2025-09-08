import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'

export function useDepositHistoryApi() {
  const config = useRuntimeConfig()
  const { getToken } = useAuthApi()

  const fetchWithAuth = async <T = any>(url: string, options: RequestInit = {}): Promise<{ status: string; data?: T; message?: string }> => {
    try {
      const token = getToken()
      if (!token) throw new Error('JWT token not available')

      return await $fetch(url, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      })
    } catch (err: any) {
      console.error('API fetch error:', err)
      return { status: 'error', message: err.message || 'API request failed' }
    }
  }

  /** Get user deposits, optionally filtered by status or token symbol */
  const getUserDeposits = async (status?: string, token?: string) => {
    const params: Record<string, string> = {}
    if (status) params.status = status
    if (token) params.token = token

    return await fetchWithAuth<{ id: number; amount: number; tokenSymbol: string; chainName: string; status: string; createdAt: string; depositAddress: string }[]>(
      `${config.public.apiBase}/deposits/user`,
      {
        method: 'GET',
        params,
      }
    )
  }

  const getUserWithdrawals = async (status?: string, token?: string) => {
    const params: Record<string, string> = {}
    if (status) params.status = status
    if (token) params.token = token

    return await fetchWithAuth<
      {
        id: number
        amount: number
        tokenSymbol: string
        chainName: string
        status: string
        createdAt: string
        toAddress: string
      }[]
    >(`${config.public.apiBase}/withdrawals/user`, {
      method: 'GET',
      params,
    })
  }
  

  /** Get deposit by ID */
  const getDepositById = async (id: number) => {
    return await fetchWithAuth<{ id: number; amount: number; tokenSymbol: string; chainName: string; status: string; createdAt: string; depositAddress: string }>(
      `${config.public.apiBase}/deposits/${id}`,
      { method: 'GET' }
    )
  }

  const getWithdrawalById = async (id: number) => {
    return await fetchWithAuth<{
      id: number
      amount: number
      tokenSymbol: string
      chainName: string
      status: string
      createdAt: string
      toAddress: string
    }>(`${config.public.apiBase}/withdrawals/${id}`, {
      method: 'GET',
    })
  }

  return {
    getUserDeposits,
    getDepositById,
    getUserWithdrawals,
    getWithdrawalById,
  }
}
