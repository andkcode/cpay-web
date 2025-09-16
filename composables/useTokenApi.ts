import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'

export interface Token {
  id: number
  symbol: string
  name: string
  decimals: number
  minDeposit: number
  price: number
  changePrice: number
  withdrawalFee: number
  imageBase64?: string
  imageType?: string
  minWithdrawal: number
}

export function useTokenApi() {
  const config = useRuntimeConfig()
  const { getToken } = useAuthApi()
  const fetchWithAuth = async (url, options = {}) => {
    try {
      const token = getToken()
      if (!token) throw new Error('JWT token not available')
      console.log("Sending JWT:", getToken());

      return await $fetch(url, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      })
    } catch (err) {
      console.error('API fetch error:', err)
      return { status: 'error', message: err.message || 'API request failed' }
    }
  }

  const getAllTokens = async (): Promise<Token[]> => {
    try {
      const token = getToken()
      if (!token) throw new Error('JWT token not available')

      const res = await $fetch<{ data: Token[] }>(`${config.public.apiBase}/tokens`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      return res.data || []
    } catch (err) {
      console.error('Failed to fetch tokens', err)
      return []
    }
  }
  const getChainsForToken = async (symbol) => {
    return await fetchWithAuth(`${config.public.apiBase}/tokens/${symbol}/chains`, { method: 'GET' })
  }

  return { getAllTokens, getChainsForToken }
}

