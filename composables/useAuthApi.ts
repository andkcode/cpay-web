import { ref } from 'vue'
import { useRuntimeConfig } from '#app'
import { $fetch } from 'ofetch'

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

interface SecureIssueRequest {
  telegramId: number
  timestamp: number
  signature: string
}

export function useAuthApi() {
  const config = useRuntimeConfig()
  const jwt = ref<string | null>(null)
  const telegramUser = ref<TelegramUser | null>(null)
  const webApp = ref<any>(null)

  // Initialize state from localStorage
  const initFromStorage = () => {
    const storedJwt = localStorage.getItem('jwt')
    const storedUser = localStorage.getItem('telegramUser')
    
    if (storedJwt) jwt.value = storedJwt
    if (storedUser) telegramUser.value = JSON.parse(storedUser)
  }

  // Init Telegram WebApp
  const initWebApp = async () => {
    try {
      const { useWebApp } = await import('vue-tg')
      webApp.value = useWebApp()
      if (!webApp.value?.initDataUnsafe) {
        console.error('WebApp init failed - no initDataUnsafe')
        return false
      }
      return true
    } catch (err) {
      console.error('Telegram WebApp init error:', err)
      return false
    }
  }

  const detectTelegramUser = async () => {
    if (!webApp.value) await initWebApp()
    const user = webApp.value?.initDataUnsafe?.user
    
    // If no user from WebApp, try from localStorage
    if (!user && telegramUser.value) {
      return telegramUser.value
    }
    if (!user) return null

    telegramUser.value = {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      username: user.username,
      language_code: user.language_code
    }
    
    // Store user in localStorage
    localStorage.setItem('telegramUser', JSON.stringify(telegramUser.value))
    return telegramUser.value
  }

  // Base64 URL-safe encoder
  const base64UrlEncode = (bytes: Uint8Array) => {
    let binary = ''
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }

  const generateSignature = async (data: string, secret: string): Promise<string> => {
    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(data))
    return base64UrlEncode(new Uint8Array(sig))
  }

  const requestJwt = async (telegramId: number): Promise<IssueResponse> => {
    const timestamp = Date.now()
    const data = `${telegramId}:${timestamp}`
    const signature = await generateSignature(data, config.public.botSecret)

    const body: SecureIssueRequest = { telegramId, timestamp, signature }

    const response = await $fetch<BaseResponse<IssueResponse>>(
      `${config.public.apiBase}/auth/secure-jwt`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }
    )
    
    return response.data
  }

  const issueSecureJwt = async () => {
    const user = await detectTelegramUser()
    if (!user) throw new Error('No Telegram user detected')
    const tokenData = await requestJwt(user.id)
    jwt.value = tokenData.bearer
    localStorage.setItem('jwt', tokenData.bearer)
    return tokenData
  }

  const getToken = () => jwt.value || localStorage.getItem('jwt')

  const fetchWithJwt = async <T>(endpoint: string) => {
    const token = getToken()
    if (!token) throw new Error('No JWT token available')
    return await $fetch<BaseResponse<T>>(`${config.public.apiBase}${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
  }

  // Call initFromStorage when the composable is created
  initFromStorage()

  return { 
    issueSecureJwt, 
    getToken, 
    fetchWithJwt, 
    jwt, 
    telegramUser, 
    detectTelegramUser,
    initFromStorage  // Export if needed elsewhere
  }
}
