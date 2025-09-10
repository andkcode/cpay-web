// composables/useWithdrawalApi.ts
import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'

export interface Token {
  symbol: string
  available: number
  locked: number
  icon: string
  withdrawalFee: number
  minWithdrawal: number
  decimals: number
}

export function useWithdrawalApi() {
  const config = useRuntimeConfig()
  const { getToken } = useAuthApi()

  const fetchWithAuth = async (url: string, options: Record<string, any> = {}) => {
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

  /** Get all tokens with balances */
  const getAllTokens = async () => {
    return await fetchWithAuth(`${config.public.apiBase}/balance`, { method: 'GET' })
  }

  /** Get chains for a specific token symbol */
  const getChainsForToken = async (symbol: string) => {
    return await fetchWithAuth(`${config.public.apiBase}/tokens/${symbol}/chains`, { method: 'GET' })
  }

  /** Create a withdrawal */
  const createWithdrawal = async (tokenSymbol: string, chainName: string, amount: string, toAddress: string) => {
    return await fetchWithAuth(`${config.public.apiBase}/withdrawals/create`, {
      method: 'POST',
      body: { tokenSymbol, chainName, amount, toAddress },
    })
  }

  /**
   * Full flow: get chains for token -> create withdrawal on first chain
   * @param tokenSymbol
   * @param amount
   * @param toAddress
   */
  const withdrawToken = async (tokenSymbol: string, amount: string, toAddress: string) => {
    const chainsResponse = await getChainsForToken(tokenSymbol)
    if (chainsResponse.status !== 'success' || !chainsResponse.data?.length) {
      return { status: 'error', message: 'No chains found for token' }
    }

    // Pick first chain (custom logic can be added)
    const chainName = chainsResponse.data[0].name || chainsResponse.data[0].symbol
    return await createWithdrawal(tokenSymbol, chainName, amount, toAddress)
  }

  return {
    getAllTokens,
    getChainsForToken,
    createWithdrawal,
    withdrawToken,
  }
}
