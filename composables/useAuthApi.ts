import { ref } from 'vue'
import { useRuntimeConfig } from '#app'
import { $fetch } from 'ofetch' // Add this import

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

// Add new interface for secure request
interface SecureIssueRequest {
  telegramId: number;
  timestamp: number;
  signature: string;
}

export function useAuthApi() {
  const config = useRuntimeConfig()
  const jwt = ref<string | null>(null)
  const telegramUser = ref<TelegramUser | null>(null)
  
  // Add ref for webApp
  const webApp = ref<any>(null)

  // Initialize webApp
  const initWebApp = async () => {
    try {
      const { useWebApp } = await import('vue-tg')
      webApp.value = useWebApp()
      
      // Add check for successful initialization
      if (!webApp.value?.initDataUnsafe) {
        console.error('WebApp initialization failed - no initDataUnsafe')
        return false
      }
      
      return true
    } catch (error) {
      console.error('Failed to initialize Telegram WebApp:', error)
      return false
    }
  }

  const detectTelegramUser = async () => {
    if (!webApp.value) {
      await initWebApp()
    }

    const user = webApp.value?.initDataUnsafe?.user
    if (!user) {
      console.log("No Telegram user data found in WebApp initData")
      return null
    }

    telegramUser.value = {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      username: user.username,
      language_code: user.language_code,
    }
    console.log('Detected Telegram user:', telegramUser.value)

    return telegramUser.value
  }

  const issueJwt = async () => {
    const user = await detectTelegramUser()
    if (!user) throw new Error('No Telegram user available')

    try {
      // Log the API URL for debugging
      console.log('Calling API:', config.public.apiBase)
      
      const res = await $fetch<BaseResponse<IssueResponse>>(
        `${config.public.apiBase}/auth/tg-jwt`,
        {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            // Add accept header
            'Accept': 'application/json'
          },
          body: { initData: webApp.value?.initDataUnsafe }
        }
      )

      console.log('API Response:', res) // Add response logging

      if (res.success && res.data?.bearer) {
        jwt.value = res.data.bearer
        localStorage.setItem('jwt', res.data.bearer)
      }
      return res

    } catch (error) {
      console.error('Failed to issue JWT:', error)
      // Add more detailed error logging
      if (error.response) {
        console.error('Error response:', await error.response.json())
      }
      throw error
    }
  }

  const issueSecureJwt = async () => {
    const user = await detectTelegramUser()
    if (!user) throw new Error('No Telegram user available')

    try {
      const timestamp = Date.now()
      const signature = await generateSignature(
        user.id,
        timestamp,
        config.public.botSecret
      )

      const secureRequest: SecureIssueRequest = {
        telegramId: user.id,
        timestamp,
        signature
      }

      console.log('Calling secure API:', config.public.apiBase)
      
      const res = await $fetch<BaseResponse<IssueResponse>>(
        `${config.public.apiBase}/auth/secure-jwt`,
        {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: secureRequest
        }
      )

      console.log('API Response:', res)

      if (res.success && res.data?.bearer) {
        jwt.value = res.data.bearer
        localStorage.setItem('jwt', res.data.bearer)
      }
      return res

    } catch (error) {
      console.error('Failed to issue secure JWT:', error)
      if (error.response) {
        console.error('Error response:', await error.response.json())
      }
      throw error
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

  return { 
    issueJwt,
    issueSecureJwt, // Add new secure method
    getToken, 
    fetchWithJwt, 
    jwt, 
    telegramUser, 
    detectTelegramUser 
  }
}
