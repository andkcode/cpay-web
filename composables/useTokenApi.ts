import { $fetch } from 'ofetch'
import { useAuthApi } from './useAuthApi'
import { useRuntimeConfig } from '#app'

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

interface Chain {
  id: number
  name: string
  fullName: string
  symbol: string
  networkId: string
  imageBase64?: string
  imageType?: string
  isTestnet: boolean
}

interface ChainResponse {
  data: Chain[]
  status: string
  message?: string
}

interface TokenResponse {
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

  const getAllTokens = async (): Promise<Token[]> => {
    try {
      const token = getToken()
      if (!token) throw new Error('JWT token not available')

      const res = await $fetch<{ data: Token[] }>(
        `${config.public.apiBase}/tokens`,
        {}
      )

      return res.data || []
    } catch (err) {
      console.error('Failed to fetch tokens', err)
      return []
    }
  }
  const getChainsForToken = async (symbol: string): Promise<Chain[]> => {
    try {
      const response = await $fetch<ChainResponse>(
        `${config.public.apiBase}/tokens/${symbol}/chains`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
          },
        }
      )
      return response.data || []
    } catch (error) {
      console.error(`Failed to fetch chains for token ${symbol}:`, error)
      return []
    }
  }

  const getTokenById = async (id: number): Promise<Token | null> => {
    try {
      const token = getToken()
      if (!token) throw new Error('JWT token not available')

      const response = await $fetch<BaseResponse<TokenResponse>>(
        `${config.public.apiBase}/tokens/${id}`,
        {
          method: 'GET',
          headers: {
            Accept: 'application/json',
          },
        }
      )

      return response.data || null
    } catch (error) {
      console.error(`Failed to fetch token ${id}:`, error)
      return null
    }
  }

  return { getAllTokens, getChainsForToken, getTokenById }
}
