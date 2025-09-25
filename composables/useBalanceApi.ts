import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'
import { $fetch } from 'ofetch'

export function useBalanceApi() {
  const config = useRuntimeConfig()
  const { getToken, refreshTokenIfNeeded, issueSecureJwt } = useAuthApi() 

  const getBalances = async () => {
    try {
      // 1️⃣ Get JWT from storage
      await refreshTokenIfNeeded()

      let token = getToken()
      // 2️⃣ If no token, issue a new one
      if (!token) {
        const issued = await issueSecureJwt()
        token = issued.bearer
      }

      // 3️⃣ Call the protected endpoint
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
