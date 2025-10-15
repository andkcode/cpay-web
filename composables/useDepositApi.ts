// composables/useDepositApi.ts
import { useAuthApi } from '@/composables/useAuthApi'
import type { Token, Chain } from '@/stores/useTokenStore'

/**
 * ====== API Response Types ======
 */
interface DepositAddressResponse {
  status: string
  data: string
  message?: string
}

interface DepositQrResponse {
  status: string
  data: string // base64 string
  message?: string
}

interface TokensResponse {
  status: string
  data: Token[]
  message?: string
}

interface ChainsResponse {
  status: string
  data: Chain[]
  message?: string
}

export interface DepositWithQrResult {
  address: string
  qrDataUrl: string | null
}

/**
 * ====== useDepositApi Composable ======
 * Low-level API wrapper for deposit-related endpoints
 * Works with useAuthApi for JWT handling
 * Does NOT manage state - that's the store's job
 */
export function useDepositApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  /**
   * Fetch all available tokens
   */
  async function getAllTokens(): Promise<Token[]> {
    if (!isAuthenticated.value.value) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetchWithJwt<TokensResponse>('/tokens', {
        method: 'GET',
      })

      return response?.data ?? []
    } catch (err: any) {
      console.error('getAllTokens error:', err)
      throw new Error(err?.message || 'Failed to fetch tokens')
    }
  }

  /**
   * Fetch chains for a specific token symbol
   */
  async function getChainsForToken(symbol: string): Promise<Chain[]> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!symbol) {
      throw new Error('Token symbol is required')
    }

    try {
      const response = await fetchWithJwt<ChainsResponse>(
        `/tokens/${encodeURIComponent(symbol)}/chains`,
        { method: 'GET' }
      )

      return response?.data ?? []
    } catch (err: any) {
      console.error(`getChainsForToken(${symbol}) error:`, err)
      throw new Error(err?.message || `Failed to fetch chains for ${symbol}`)
    }
  }

  /**
   * Get deposit address for a specific chain
   */
  async function getDepositAddress(chainName: string): Promise<string> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!chainName) {
      throw new Error('Chain name is required')
    }

    try {
      const response = await fetchWithJwt<DepositAddressResponse>('/deposits/address', {
        method: 'GET',
        params: { chainName },
      })

      const address = response?.data
      if (!address || typeof address !== 'string') {
        throw new Error('Invalid deposit address received')
      }

      return address
    } catch (err: any) {
      console.error(`getDepositAddress(${chainName}) error:`, err)
      throw new Error(err?.message || 'Failed to fetch deposit address')
    }
  }

  /**
   * Get QR code data URL for deposit
   */
  async function getDepositQr(
    chainName: string,
    tokenSymbol: string,
    address: string
  ): Promise<string | null> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!chainName || !tokenSymbol || !address) {
      throw new Error('Chain name, token symbol, and address are required')
    }

    try {
      const response = await fetchWithJwt<DepositQrResponse>('/deposits/qr', {
        method: 'GET',
        params: { chainName, tokenSymbol, address },
      })

      const base64Data = response?.data
      if (!base64Data) {
        return null
      }

      // Convert base64 to data URL
      return `data:image/png;base64,${base64Data}`
    } catch (err: any) {
      console.error('getDepositQr error:', err)
      // Return null instead of throwing for QR generation failures
      return null
    }
  }

  /**
   * Convenience method: Get deposit address + QR in one call
   * This is useful for components that need both
   */
  async function getDepositWithQr(
    chainName: string,
    tokenSymbol: string
  ): Promise<DepositWithQrResult> {
    const address = await getDepositAddress(chainName)
    const qrDataUrl = await getDepositQr(chainName, tokenSymbol, address)

    return { address, qrDataUrl }
  }

  return {
    // Basic methods
    getAllTokens,
    getChainsForToken,
    getDepositAddress,
    getDepositQr,
    // Convenience methods
    getDepositWithQr,
    // Auth check
    isAuthenticated,
  }
}

/**
 * ====== useFullDepositApi Composable ======
 * High-level wrapper that combines deposit API with store integration
 * Use this in components for automatic state management
 */
export function useFullDepositApi() {
  const api = useDepositApi()
  
  return {
    // Re-export all methods for backward compatibility
    ...api,
    
    // Alias for backward compatibility with existing code
    fetchDepositWithQr: api.getDepositWithQr,
  }
}