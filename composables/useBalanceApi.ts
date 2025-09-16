import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'

export function useBalanceApi() {
  const config = useRuntimeConfig()
  const { getToken, issueJwt } = useAuthApi() 

  const getBalances = async () => {
    try {
      // Try to get JWT from storage or issue a new one
      let token = getToken()
      if (!token) {
        const res = await issueJwt() // Issue a new JWT if none
        token = res.data?.bearer
        if (!token) throw new Error('JWT token not available')
      }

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
