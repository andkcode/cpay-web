import { ref } from 'vue'
import { useRuntimeConfig } from '#app'

interface IssueRequest {
  telegramId: number
}

interface IssueResponse {
  bearer: string
  expiresAt: number
}

interface BaseResponse<T> {
  status: string
  message?: string
  data?: T
  success?: boolean
}

export function useAuthApi() {
  const config = useRuntimeConfig()
  const jwt = ref<string | null>(null)

  // 1️⃣ Issue JWT
  const issueJwt = async (telegramId: number) => {
    try {
      const res = await $fetch<BaseResponse<IssueResponse>>(
        `${config.public.apiBase}/auth/jwt`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Bot-Token': "some_test_token", // set your bot token in runtime config
          },
          body: { telegramId },
        }
      )
     jwt.value = res.data.bearer
        localStorage.setItem('jwt', res.data.bearer)
      if (res.success && res.data?.bearer) {
        jwt.value = res.data.bearer
        localStorage.setItem('jwt', res.data.bearer)
      }

      return res
    } catch (err) {
      console.error('JWT issue error:', err)
      return { status: 'error', message: 'Failed to issue JWT' }
    }
  }

  // 2️⃣ Get stored token
  const getToken = () => jwt.value || localStorage.getItem('jwt')

  // 3️⃣ Call protected endpoint with JWT
  const fetchWithJwt = async <T>(endpoint: string) => {
    const token = getToken()
    if (!token) throw new Error('No JWT token available')

    return await $fetch<BaseResponse<T>>(`${config.public.apiBase}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
  }

  return { issueJwt, getToken, fetchWithJwt, jwt }
}
