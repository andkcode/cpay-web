import { useAuthApi } from '@/composables/useAuthApi'

/**
 * ====== API Response Types ======
 */
interface BalanceItem {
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
 */
export function useBalanceApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  /**
   * Fetch user balances
   * Returns normalized balance data with available/locked/total
   */
  async function getBalances(): Promise<Record<string, BalanceItem>> {
    if (!isAuthenticated()) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetchWithJwt<BalancesResponse>('/balance', {
        method: 'GET',
      })

      return response?.data ?? {}
    } catch (err: any) {
      console.error('[useBalanceApi] getBalances error:', err)
      throw err
    }
  }

  return { 
    getBalances 
  }
}

export type { BalanceItem, BalancesResponse }