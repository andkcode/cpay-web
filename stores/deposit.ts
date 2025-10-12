// stores/useFullDeposit.ts
import { defineStore } from 'pinia'
import { useRuntimeConfig } from '#app'
import { useAuthStore } from './useAuth'
import { useAuthApi } from './useAuthApi'

export const useFullDepositStore = defineStore('fullDeposit', () => {
  const config = useRuntimeConfig()
  const auth = useAuthStore()
  const { issueSecureJwt } = useAuthApi()

  /**
   * Получение заголовков с токеном.
   * Если токен отсутствует — запрашиваем новый.
   */
  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    if (!auth.token) {
      const issued = await issueSecureJwt()
      if (!issued?.bearer) {
        auth.clearToken()
        throw new Error('Unable to issue JWT')
      }
      auth.setToken(issued.bearer, issued.expiresAt)
    }
    return { Authorization: `Bearer ${auth.token}` }
  }

  /** Получить все токены */
  const getAllTokens = async () => {
    return await $fetch(`${config.public.apiBase}/tokens`, {
      method: 'GET',
      headers: await getAuthHeaders(),
    })
  }

  /** Получить список цепей по символу токена */
  const getChainsForToken = async (symbol: string) => {
    return await $fetch(`${config.public.apiBase}/tokens/${symbol}/chains`, {
      method: 'GET',
      headers: await getAuthHeaders(),
    })
  }

  /** Получить адрес для депозита по имени сети */
  const getDepositAddress = async (chainName: string) => {
    return await $fetch(`${config.public.apiBase}/deposits/address`, {
      method: 'GET',
      headers: await getAuthHeaders(),
      params: { chainName },
    })
  }

  /** Получить QR-код депозита */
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
    return blob?.data ? `data:image/png;base64,${blob.data}` : null
  }

  /** Полный поток: адрес + QR */
  const getDepositWithQr = async (chainName: string, tokenSymbol: string) => {
    const depositResponse = await getDepositAddress(chainName)
    if (!depositResponse || depositResponse.status === 'error') return depositResponse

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
})
