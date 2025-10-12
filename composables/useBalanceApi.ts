// composables/useBalanceApi.ts
import { useAuthApi } from '@/composables/useAuthApi'

/**
 * useBalanceApi
 * - Обеспечивает безопасный доступ к API /balance через JWT
 * - Автоматически обновляет токен при необходимости
 * - Изолирован от UI и store
 */
export function useBalanceApi() {
  const { fetchWithJwt, refreshTokenIfNeeded, issueSecureJwt } = useAuthApi()

  /**
   * Fetch user balances
   * Automatically handles token refresh and retry logic
   */
  async function fetchBalances() {
    try {
      await refreshTokenIfNeeded()

      const result = await fetchWithJwt<Record<string, number>>('/balance', {
        method: 'GET',
      })

      return result
    } catch (err: any) {
      console.error('[useBalanceApi] fetchBalances error:', err)
      return { success: false, message: err?.message || 'Fetch balances failed' }
    }
  }

  return { fetchBalances }
}
