// composables/useBalanceApi.ts
import { useAuthApi } from '@/composables/useAuthApi'

export interface BalanceItem {
  available: number
  locked: number
  total: number
}

interface BalancesResponse {
  status: string
  message?: string
  data: Record<string, BalanceItem>
  success?: boolean
}

export function useBalanceApi() {
  const { fetchWithJwt, isAuthenticated, getToken } = useAuthApi()

  async function ensureAuth() {
    if (!isAuthenticated.value || !getToken()) {
      throw new Error('Not authenticated')
    }
  }

  async function getBalances(): Promise<Record<string, BalanceItem>> {
    await ensureAuth()
    try {
      const response = await fetchWithJwt<BalancesResponse>('/balance', { method: 'GET' })
      if (!response?.data) throw new Error(response?.message || 'No balance data received')
      return response.data
    } catch (err: any) {
      console.error('[useBalanceApi] getBalances error:', err)
      throw err
    }
  }

  return { getBalances }
}
