// composables/useWithdrawalApi.ts
import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'
import { $fetch } from 'ofetch'

export interface Token {
  symbol: string
  available: number
  locked: number
  icon: string
  imageBase64?: string
  imageType?: string
  withdrawalFee: number
  minWithdrawal: number
  decimals: number
}

export function useWithdrawalApi() {
  const config = useRuntimeConfig()
  const { getToken, issueSecureJwt } = useAuthApi()

  const getAuthToken = async () => {
    let token = getToken()
    if (!token) {
      const issued = await issueSecureJwt()
      token = issued.bearer
    }
    return token
  }

  const getAllTokens = async () => {
    try {
      const token = await getAuthToken()
      return await $fetch(`${config.public.apiBase}/balance`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
      })
    } catch (err: any) {
      console.error('API fetch error:', err)
      return { status: 'error', message: err.message || 'API request failed' }
    }
  }

  /** Get chains for a specific token symbol */
  const getChainsForToken = async (symbol: string) => {
    try {
      const token = await getAuthToken()
      const res = await $fetch(
        `${config.public.apiBase}/tokens/${symbol}/chains`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      if (!res || !Array.isArray(res.data)) {
        return { status: 'error', message: 'No chains found for token' }
      }

      return res
    } catch (err: any) {
      console.error('API fetch error:', err)
      return { status: 'error', message: err.message || 'API request failed' }
    }
  }

  /** Create a withdrawal */
  const createWithdrawal = async (
    tokenSymbol: string,
    chainName: string,
    amount: string,
    toAddress: string
  ) => {
    try {
      const token = await getAuthToken()
      return await $fetch(`${config.public.apiBase}/withdrawals/create`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: { tokenSymbol, chainName, amount, toAddress },
      })
    } catch (err: any) {
      console.error('API fetch error:', err)
      return { status: 'error', message: err.message || 'API request failed' }
    }
  }

  /**
   * Full flow: get chains for token -> create withdrawal on first chain
   */
  const withdrawToken = async (
    tokenSymbol: string,
    amount: string,
    toAddress: string
  ) => {
    const chainsResponse = await getChainsForToken(tokenSymbol)
    if (chainsResponse.status !== 'success' || !chainsResponse.data?.length) {
      return { status: 'error', message: 'No chains found for token' }
    }

    const chainName =
      chainsResponse.data[0].name || chainsResponse.data[0].symbol
    return await createWithdrawal(tokenSymbol, chainName, amount, toAddress)
  }

  return {
    getAllTokens,
    getChainsForToken,
    createWithdrawal,
    withdrawToken,
  }
}
