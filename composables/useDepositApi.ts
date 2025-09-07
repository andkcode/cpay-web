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

  /**
   * Full flow: get all tokens -> pick first chain for token -> get deposit address
   * @param {string} tokenSymbol
   */
  const getDepositForToken = async (tokenSymbol) => {
    const chainsResponse = await getChainsForToken(tokenSymbol)
    if (chainsResponse.status !== 'success' || !chainsResponse.data?.length) {
      return { status: 'error', message: 'No chains found for token' }
    }

    // Pick first chain (or implement custom logic)
    const chainName = chainsResponse.data[0].name || chainsResponse.data[0].symbol
    return await getDepositAddress(chainName)
  }

  return {
    getAllTokens,
    getChainsForToken,
    getDepositAddress,
    getDepositForToken,
  }
}
