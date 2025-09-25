// composables/useFullDepositApi.ts
import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'

export function useFullDepositApi() {
  const config = useRuntimeConfig()
  const { getToken, issueSecureJwt } = useAuthApi()

  const getAuthHeaders = async () => {
    let token = getToken()
    if (!token) {
      const issued = await issueSecureJwt()
      token = issued.bearer
    }
    return { Authorization: `Bearer ${token}` }
  }

  /** Get all tokens */
  const getAllTokens = async () => {
    return await $fetch(`${config.public.apiBase}/tokens`, {
      method: 'GET',
      headers: await getAuthHeaders(),
    })
  }

  /** Get chains for a specific token symbol */
  const getChainsForToken = async (symbol: string) => {
    return await $fetch(`${config.public.apiBase}/tokens/${symbol}/chains`, {
      method: 'GET',
      headers: await getAuthHeaders(),
    })
  }

  /** Get deposit address for a specific chain name */
  const getDepositAddress = async (chainName: string) => {
    return await $fetch(`${config.public.apiBase}/deposits/address`, {
      method: 'GET',
      headers: await getAuthHeaders(),
      params: { chainName },
    })
  }

  /** Get QR code image for a deposit */
  const getDepositQr = async (
    chainName: string,
    tokenSymbol: string,
    address: string
  ) => {
    const blob = await $fetch(`${config.public.apiBase}/deposits/qr`, {
      method: 'GET',
      headers: await getAuthHeaders(),
      params: { chainName, tokenSymbol, address },
    })
    return blob.data ? `data:image/png;base64,${blob.data}` : null
  }

  /** Full flow: get deposit + QR */
  const getDepositWithQr = async (chainName: string, tokenSymbol: string) => {
    const depositResponse = await getDepositAddress(chainName)
    if (!depositResponse || depositResponse.status === 'error')
      return depositResponse

    const address = depositResponse.data
    const qrDataUrl = await getDepositQr(chainName, tokenSymbol, address)

    return { status: 'success', data: { address, qrDataUrl } }
  }

  return {
    getAllTokens,
    getChainsForToken,
    getDepositAddress,
    getDepositQr,
    getDepositWithQr,
  }
}
