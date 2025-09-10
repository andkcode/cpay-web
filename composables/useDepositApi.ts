import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'

export function useFullDepositApi() {
  const config = useRuntimeConfig()
  const { getToken } = useAuthApi()

  const fetchWithAuth = async (url, options = {}) => {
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
    } catch (err) {
      console.error('API fetch error:', err)
      return { status: 'error', message: err.message || 'API request failed' }
    }
  }

  /** Get all tokens */
  const getAllTokens = async () => {
    return await fetchWithAuth(`${config.public.apiBase}/tokens`, { method: 'GET' })
  }

  /** Get chains for a specific token symbol */
  const getChainsForToken = async (symbol) => {
    return await fetchWithAuth(`${config.public.apiBase}/tokens/${symbol}/chains`, { method: 'GET' })
  }

  /** Get deposit address for a specific chain name */
  const getDepositAddress = async (chainName) => {
    return await fetchWithAuth(`${config.public.apiBase}/deposits/address`, {
      method: 'GET',
      params: { chainName },
    })
  }

  /** Get QR code image for a deposit */
  const getDepositQr = async (chainName, tokenSymbol, address) => {
    // Use responseType 'blob' to get the image
    const blob = await fetchWithAuth(`${config.public.apiBase}/deposits/qr`, {
      method: 'GET',
      params: { chainName, tokenSymbol, address },
    })
    return blob.data ? `data:image/png;base64,${blob.data}` : null
  }

  /** Full flow: get deposit + QR */
  const getDepositWithQr = async (chainName, tokenSymbol) => {
    const depositResponse = await getDepositAddress(chainName)
    if (depositResponse.status !== 'success') return depositResponse

    const address = depositResponse.data
    const qrDataUrl = await getDepositQr(chainName, tokenSymbol, address)
    console.log('QR Data URL:', qrDataUrl)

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
