import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'
import { $fetch } from 'ofetch'

export function useBalanceApi() {
  const config = useRuntimeConfig()
  const { getToken, issueSecureJwt } = useAuthApi() 

  const getBalances = async () => {
    try {
      // Получаем JWT, если его нет — создаём новый
      let token = getToken()
      if (!token) {
        const issued = await issueSecureJwt()
        token = issued.bearer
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
