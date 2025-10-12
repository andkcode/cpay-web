// composables/useDepositApi.ts
import { useRuntimeConfig } from '#app'
import { useAuthApi } from '@/composables/useAuthApi'

/**
 * Thin low-level wrapper for deposit-related HTTP endpoints.
 * - delegates auth and retry logic to useAuthApi().fetchWithJwt
 * - returns raw response bodies (no heavy transformation)
 */

export function useDepositApi() {
  const config = useRuntimeConfig()
  const { fetchWithJwt, issueSecureJwt } = useAuthApi()

  // helper to call endpoints with the existing centralized fetchWithJwt
  // fetchWithJwt already attaches Bearer token and handles refresh-on-401
  async function getAllTokens() {
    const res = await fetchWithJwt('/tokens', { method: 'GET' })
    // normalized: some backends return { data: [...] } or raw array
    return (res?.data ?? res) as any
  }

  async function getChainsForToken(symbol: string) {
    const res = await fetchWithJwt(`/tokens/${encodeURIComponent(symbol)}/chains`, { method: 'GET' })
    return (res?.data ?? res) as any
  }

  async function getDepositAddress(chainName: string) {
    const res = await fetchWithJwt('/deposits/address', {
      method: 'GET',
      params: { chainName },
    })
    // data might be address string or { data: address }
    return (res?.data ?? res) as any
  }

  async function getDepositQr(chainName: string, tokenSymbol: string, address: string) {
    // Some endpoints may return { data: base64 } or raw { data: ... }
    // We expect the server to return the base64 body (or { data: base64 })
    const res = await fetchWithJwt('/deposits/qr', {
      method: 'GET',
      params: { chainName, tokenSymbol, address },
    }) as any
    // If API returns { data: 'base64' }, map it to dataUrl; if returns binary blob, user code must handle it.
    const b64 = res?.data ?? null
    return b64 ? `data:image/png;base64,${b64}` : null
  }

  return {
    getAllTokens,
    getChainsForToken,
    getDepositAddress,
    getDepositQr,
  }
}
