import { ref } from 'vue'
import { useRuntimeConfig } from '#app'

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

interface TelegramUser {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  language_code?: string
  is_premium?: boolean
}

const isTelegramWebApp = () =>
  typeof window !== 'undefined' &&
  window.Telegram?.WebApp &&
  Boolean(window.Telegram.WebApp.initData)


export function useAuthApi() {
  const config = useRuntimeConfig()
  const jwt = ref<string | null>(null)
  const telegramUser = ref<TelegramUser | null>(null)

  // ✅ Detect Telegram WebApp user
  const detectTelegramUser = () => {
    if (isTelegramWebApp()) {
      const tg = window.Telegram.WebApp
      telegramUser.value = tg.initDataUnsafe?.user || null
      return telegramUser.value
    }
  
    // fallback for dev/local testing
    telegramUser.value = {
      id: 1329188988,
      first_name: 'Dev',
      last_name: 'User',
      username: 'dev_user',
      language_code: 'en',
    }
    return telegramUser.value
  }
  

  const issueJwt = async () => {
    const user = detectTelegramUser()
    if (!user) throw new Error('No Telegram user available')
  
    if (isTelegramWebApp()) {
      // ✅ Telegram flow
      const res = await $fetch<BaseResponse<IssueResponse>>(
        `${config.public.apiBase}/auth/tg-jwt`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: { initData: window.Telegram.WebApp.initData },
        }
      )
      if (res.success && res.data?.bearer) {
        jwt.value = res.data.bearer
        localStorage.setItem('jwt', res.data.bearer)
      }
      return res
    } else {
      // ✅ Fallback secure-jwt for local testing
      const timestamp = Date.now()
      console.log(config.public.botSecret)
      const signature = await generateSignature(user.id, timestamp, config.public.botSecret)
  
      const res = await $fetch<BaseResponse<IssueResponse>>(
        `${config.public.apiBase}/auth/secure-jwt`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: {
            telegramId: user.id,
            timestamp,
            signature,
          },
        }
      )
      jwt.value = res.data.bearer
      localStorage.setItem('jwt', res.data.bearer)
      
      return res
    }
  }
  
  const generateSignature = async (telegramId: number, timestamp: number, secret: string) => {
    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
  
    const data = encoder.encode(`${telegramId}:${timestamp}`)
    const signatureBuffer = await crypto.subtle.sign('HMAC', key, data)
  
    // Convert to Base64 URL-safe (no padding, replace + and /)
    let base64 = btoa(String.fromCharCode(...new Uint8Array(signatureBuffer)))
    base64 = base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  
    return base64
  }
  
  

  // ✅ Get stored token
  const getToken = () => jwt.value || localStorage.getItem('jwt')

  // ✅ Call protected endpoint with JWT
  const fetchWithJwt = async <T>(endpoint: string) => {
    const token = getToken()
    if (!token) throw new Error('No JWT token available')

    return await $fetch<BaseResponse<T>>(`${config.public.apiBase}${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  }

  return { issueJwt, getToken, fetchWithJwt, jwt, telegramUser, detectTelegramUser }
}
