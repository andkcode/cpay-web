// composables/useDepositApi.ts
import { computed } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'
import type { Token, Chain } from '@/stores/useTokenStore'

/**
 * ====== API Response Types ======
 * (Existing names preserved)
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
 * ====== Helpers / Utilities ======
 */

/** Strongly-typed wrapper to normalize fetch result shapes */
type ApiResult<T> = T

/** Centralized error handler for API layer */
function handleApiError(ctx: string, err: unknown): never {
  // Keep minimal transformation, but guarantee string message
  const message =
    err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unknown API error'
  // Log with context for observability (can be replaced with telemetry)
  // eslint-disable-next-line no-console
  console.error(`[useDepositApi] ${ctx} —`, message, err)
  throw new Error(message)
}

/**
 * ====== useDepositApi Composable ======
 * Low-level API wrapper for deposit-related endpoints.
 * - Does NOT manage application state (store does).
 * - Preserves existing exported names.
 */
export function useDepositApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  /**
   * Robust check that works if isAuthenticated is Ref<boolean> or boolean-like
   */
  const _isAuthenticated = computed<boolean>(() => {
    // handle case when isAuthenticated is a Ref<boolean>
    // and also when useAuthApi returns a plain boolean
    // (preserve original name by not renaming exported value)
    // @ts-expect-error - defensive check of nested value
    if (typeof isAuthenticated === 'object' && 'value' in (isAuthenticated as any)) {
      // nested double-ref safety (some previous code used .value.value)
      const maybeNested = (isAuthenticated as any).value
      if (typeof maybeNested === 'object' && 'value' in maybeNested) {
        return Boolean(maybeNested.value)
      }
      return Boolean(maybeNested)
    }
    return Boolean(isAuthenticated)
  })

  /**
   * Generic typed fetch wrapper to centralize error handling.
   */
  async function typedFetch<TRes>(...args: Parameters<typeof fetchWithJwt>): Promise<ApiResult<TRes>> {
    try {
      const res = await fetchWithJwt<TRes>(...args)
      return res as ApiResult<TRes>
    } catch (err) {
      handleApiError('typedFetch', err)
    }
  }

  /**
   * Fetch all available tokens
   */
  async function getAllTokens(): Promise<Token[]> {
    if (!_isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await typedFetch<TokensResponse>('/tokens', { method: 'GET' })
      return response?.data ?? []
    } catch (err) {
      // rethrow with consistent message
      handleApiError('getAllTokens', err)
    }
  }

  /**
   * Fetch chains for a specific token symbol
   */
  async function getChainsForToken(symbol: string): Promise<Chain[]> {
    if (!_isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!symbol) {
      throw new Error('Token symbol is required')
    }

    try {
      const response = await typedFetch<ChainsResponse>(`/tokens/${encodeURIComponent(symbol)}/chains`, {
        method: 'GET',
      })
      return response?.data ?? []
    } catch (err) {
      handleApiError(`getChainsForToken(${symbol})`, err)
    }
  }

  /**
   * Get deposit address for a specific chain
   */
  async function getDepositAddress(chainName: string): Promise<string> {
    if (!_isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!chainName) {
      throw new Error('Chain name is required')
    }

    try {
      const response = await typedFetch<DepositAddressResponse>('/deposits/address', {
        method: 'GET',
        params: { chainName },
      })

      const address = response?.data
      if (!address || typeof address !== 'string') {
        throw new Error('Invalid deposit address received')
      }

      return address
    } catch (err) {
      handleApiError(`getDepositAddress(${chainName})`, err)
    }
  }

  /**
   * Get QR code data URL for deposit
   * Returns null on failure to generate QR (non-fatal)
   */
  async function getDepositQr(
    chainName: string,
    tokenSymbol: string,
    address: string
  ): Promise<string | null> {
    if (!_isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!chainName || !tokenSymbol || !address) {
      throw new Error('Chain name, token symbol, and address are required')
    }

    try {
      const response = await typedFetch<DepositQrResponse>('/deposits/qr', {
        method: 'GET',
        params: { chainName, tokenSymbol, address },
      })

      const base64Data = response?.data
      if (!base64Data) {
        return null
      }

      return `data:image/png;base64,${base64Data}`
    } catch (err) {
      // For QR we intentionally return null on failure (backwards-compatible behavior).
      // But still log the error for debugging.
      // eslint-disable-next-line no-console
      console.error('[useDepositApi] getDepositQr error:', err)
      return null
    }
  }

  /**
   * Convenience method: Get deposit address + QR in one call
   */
  async function getDepositWithQr(chainName: string, tokenSymbol: string): Promise<DepositWithQrResult> {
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
    // Auth check (preserve original exported name)
    isAuthenticated: _isAuthenticated,
  }
}
