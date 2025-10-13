// composables/useTokenApi.ts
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

export interface Chain {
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
  data: Token
  status: string
  message?: string
}

export function useTokenApi() {
  const config = useRuntimeConfig()
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  /**
   * Fetch all available tokens
   */
  async function getAllTokens(): Promise<Token[]> {
    if (!isAuthenticated || !useAuthApi().getToken()) {
      throw new Error('Not authenticated')
    }

    const response = await fetchWithJwt<Token[]>(`${config.public.apiBase}/tokens`, { method: 'GET' })
    return response.data || []
  }

  /**
   * Fetch chains available for a specific token symbol
   */
  async function getChainsForToken(symbol: string): Promise<Chain[]> {
    const response = await fetchWithJwt<ChainResponse>(
      `${config.public.apiBase}/tokens/${symbol}/chains`,
      { method: 'GET' }
    )
    return response.data || []
  }

  /**
   * Fetch a single token by ID
   */
  async function getTokenById(id: number): Promise<Token | null> {
    if (!isAuthenticated || !useAuthApi().getToken()) {
      throw new Error('Not authenticated')
    }

    const response = await fetchWithJwt<TokenResponse>(
      `${config.public.apiBase}/tokens/${id}`,
      { method: 'GET' }
    )
    return response.data || null
  }

  return { getAllTokens, getChainsForToken, getTokenById }
}
