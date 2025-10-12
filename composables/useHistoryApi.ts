import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'
import { $fetch } from 'ofetch'

export function useDepositHistoryApi() {
  const config = useRuntimeConfig()
  const { getToken, issueSecureJwt } = useAuthApi()

  const fetchWithAuth = async <T>(
    url: string,
    options: { method?: string; params?: Record<string, string> } = {}
  ) => {
    let token = getToken()
    if (!token) {
      const issued = await issueSecureJwt()
      token = issued.bearer
    }

    return await $fetch<T>(url, {
      method: options.method || 'GET',
      params: options.params,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
  }

  const getUserDeposits = async (status?: string, tokenParam?: string) => {
    const params: Record<string, string> = {}
    if (status) params.status = status
    if (tokenParam) params.token = tokenParam

    return await fetchWithAuth<
      {
        id: number
        amount: number
        token: string
        chainName: string
        status: string
        createdAt: string
        depositAddress: string
      }[]
    >(`${config.public.apiBase}/deposits/user`, { params })
  }

  const getUserWithdrawals = async (status?: string, tokenParam?: string) => {
    const params: Record<string, string> = {}
    if (status) params.status = status
    if (tokenParam) params.token = tokenParam

    return await fetchWithAuth<
      {
        id: number
        amount: number
        token: string
        chainName: string
        status: string
        createdAt: string
        destinationAddress: string
      }[]
    >(`${config.public.apiBase}/withdrawals/user`, { params })
  }

  const getDepositById = async (id: number) => {
    return await fetchWithAuth<{
      id: number
      amount: number
      token: string
      chainName: string
      status: string
      createdAt: string
      depositAddress: string
    }>(`${config.public.apiBase}/deposits/${id}`)
  }

  const getWithdrawalById = async (id: number) => {
    return await fetchWithAuth<{
      id: number
      amount: number
      token: string
      chainName: string
      status: string
      createdAt: string
      destinationAddress: string
    }>(`${config.public.apiBase}/withdrawals/${id}`)
  }

  return {
    getUserDeposits,
    getDepositById,
    getUserWithdrawals,
    getWithdrawalById,
  }
}
