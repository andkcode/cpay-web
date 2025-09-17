import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'

export function useBalanceApi() {
  const config = useRuntimeConfig()
  const { getToken } = useAuthApi() 

  const getBalances = async () => {
    try {
      // Try to get JWT from storage or issue a new one
      let token = getToken()
      const balances = await $fetch(`${config.public.apiBase}/balance`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      return balances

    } catch (err: any) {
      console.error('API fetch error:', err.message || err)
      return { success: false, message: 'Failed to fetch balances' }
    }
  }

  return { getBalances }
}
