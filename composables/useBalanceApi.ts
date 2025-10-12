// composables/useBalanceApi.ts
import { useAuthApi } from '@/composables/useAuthApi'
import { useRuntimeConfig } from '#app'

/**
 * ====== API Response Types ======
 */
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

/**
 * useBalanceApi
 * - Обеспечивает безопасный доступ к API /balance через JWT
 * - Автоматически обновляет токен при необходимости
 * - Изолирован от UI и store
 * 
 * @example
 * ```ts
 * const { getBalances } = useBalanceApi()
 * const balances = await getBalances()
 * console.log(balances['USDT'].available)
 * ```
 */
export function useBalanceApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()
  const config = useRuntimeConfig()
  

  /**
   * Fetch user balances
   * Returns normalized balance data with available/locked/total per token
   */
  async function getBalances(): Promise<Record<string, BalanceItem>> {
    if (!isAuthenticated()) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetchWithJwt<BalancesResponse>(`${config.public.apiBase}/balance`, {
        method: 'GET',
      })

      if (!response?.data) {
        throw new Error(response?.message || 'No balance data received')
      }

      return response.data
    } catch (err: any) {
      console.error('[useBalanceApi] getBalances error:', err)
      throw err
    }
  }

  /**
   * Get balance for specific token symbol
   * Convenience method that fetches all balances and returns one
   */
  async function getTokenBalance(symbol: string): Promise<BalanceItem | null> {
    try {
      const balances = await getBalances()
      return balances[symbol] || null
    } catch (err: any) {
      console.error(`[useBalanceApi] getTokenBalance(${symbol}) error:`, err)
      throw err
    }
  }

  return {
    getBalances,
    getTokenBalance,
  }
}