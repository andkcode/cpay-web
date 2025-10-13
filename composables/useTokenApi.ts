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
  const API_BASE = String(config.public.apiBase || '').replace(/\/+$/, '')
  const { fetchWithJwt, isAuthenticated, getToken } = useAuthApi()

  async function ensureAuth() {
    if (!isAuthenticated.value || !getToken()) {
      throw new Error('Not authenticated')
    }
  }

  /**
   * Fetch all available tokens
   */
  async function getAllTokens(): Promise<Token[]> {
    await ensureAuth()
    const response = await fetchWithJwt<Token[]>('/tokens', { method: 'GET' })
    // fetchWithJwt returns BaseResponse<T>, so response.data is where payload is
    return (response?.data as unknown as Token[]) || []
  }

  /**
   * Fetch chains available for a specific token symbol
   */
  async function getChainsForToken(symbol: string): Promise<Chain[]> {
    await ensureAuth()
    const response = await fetchWithJwt<ChainResponse>(`/tokens/${encodeURIComponent(symbol)}/chains`, { method: 'GET' })
    return response?.data || []
  }

  /**
   * Fetch a single token by ID
   */
  async function getTokenById(id: number): Promise<Token | null> {
    await ensureAuth()
    const response = await fetchWithJwt<TokenResponse>(`/tokens/${id}`, { method: 'GET' })
    return response?.data || null
  }

  return { getAllTokens, getChainsForToken, getTokenById }
}
