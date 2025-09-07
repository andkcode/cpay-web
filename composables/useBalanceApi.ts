import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'

export function useBalanceApi() {
  const config = useRuntimeConfig()
  const { getToken } = useAuthApi() 

  const getBalances = async () => {
    try {
      const token = getToken()
      if (!token) throw new Error('JWT token not available')

      return await $fetch(`${config.public.apiBase}/balance`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      
    } catch (err) {
      console.error('API fetch error:', err)
      return { success: false, message: 'Failed to fetch balances' }
    }
  }

  return { getBalances }
}
