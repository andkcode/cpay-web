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

      
      jwt.value = res.data.bearer
      localStorage.setItem('jwt', res.data.bearer)
      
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
    // Create the data string in the same format as backend
    const data = `${telegramId}:${timestamp}`
    
    // Create encoder for UTF-8 encoding
    const encoder = new TextEncoder()
    
    // Import the secret key for HMAC-SHA256
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
  
    // Sign the data
    const signatureBuffer = await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(data)
    )
  
    // Convert to Base64URL without padding (matching Java's Base64.getUrlEncoder().withoutPadding())
    return btoa(String.fromCharCode(...new Uint8Array(signatureBuffer)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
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
    issueSecureJwt, // Add new secure method
    getToken, 
    fetchWithJwt, 
    jwt, 
    telegramUser, 
    detectTelegramUser 
  }
}
