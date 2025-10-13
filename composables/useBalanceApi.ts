// composables/useBalanceApi.ts
import { useAuthApi } from '@/composables/useAuthApi'

export interface BalanceItem {
  available: number
  locked: number
  total: number
}

interface RawBalancesData {
  available?: Record<string, number>
  locked?: Record<string, number>
}

interface BalancesResponse {
  status: string
  message?: string | null
  data?: RawBalancesData
  available: Record<string, number>
  locked: Record<string, number>
  success?: boolean
}

export function useBalanceApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  async function ensureAuth() {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }
  }

  async function getBalances(): Promise<Record<string, BalanceItem>> {
    await ensureAuth()

    try {
      const response = await fetchWithJwt<BalancesResponse>('/balance', { method: 'GET' })

      if (response.status !== 'success' || !response.data) {
        throw new Error(response.message || 'Invalid balance response')
      }

      const { available = {}, locked = {} } = response.data

      // 🔁 Normalize the API structure
      const result: Record<string, BalanceItem> = {}

      const symbols = new Set([...Object.keys(available), ...Object.keys(locked)])
      symbols.forEach((symbol) => {
        const a = available[symbol] ?? 0
        const l = locked[symbol] ?? 0
        result[symbol] = {
          available: a,
          locked: l,
          total: a + l,
        }
      })

      return result
    } catch (err: any) {
      console.error('[useBalanceApi] getBalances error:', err)
      throw new Error(err?.message || 'Failed to fetch balances')
    }
  }

  return { getBalances }
}
