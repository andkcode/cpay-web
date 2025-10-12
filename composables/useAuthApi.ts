import { ref } from 'vue'
import { $fetch } from 'ofetch'
import { useRuntimeConfig, useState } from '#app'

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

interface TokenCheckRequest {
  token: string
}

interface TokenStatusResponse {
  expired: boolean
}

export function useAuthApi() {
  const config = useRuntimeConfig()
  const jwt = useState<string>('jwt', () => '')
  const telegramUser = useState<TelegramUser | null>('telegramUser', () => null)
  const webApp = ref<any>(null)

  const getStoredToken = () => {
    if (process.client) {
      return localStorage.getItem('jwt')
    }
    return null
  }

  const setStoredToken = (token: string) => {
    if (process.client) {
      localStorage.setItem('jwt', token)
    }
    jwt.value = token
  }

  const getStoredUser = () => {
    if (process.client) {
      const stored = localStorage.getItem('telegramUser')
      return stored ? JSON.parse(stored) : null
    }
    return null
  }

  const setStoredUser = (user: TelegramUser) => {
    if (process.client) {
      localStorage.setItem('telegramUser', JSON.stringify(user))
    }
    telegramUser.value = user
  }

  // Initialize from storage only on client
  if (process.client) {
    const storedToken = getStoredToken()
    const storedUser = getStoredUser()

    if (storedToken) jwt.value = storedToken
    if (storedUser) telegramUser.value = storedUser
  }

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
      language_code: user.language_code,
    }

    // Store user in localStorage
    if (process.client) {
      localStorage.setItem('telegramUser', JSON.stringify(telegramUser.value))
    }
    return telegramUser.value
  }

  // Base64 URL-safe encoder
  const base64UrlEncode = (bytes: Uint8Array) => {
    let binary = ''
    for (let i = 0; i < bytes.length; i++)
      binary += String.fromCharCode(bytes[i])
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
  }

  const generateSignature = async (
    data: string,
    secret: string
  ): Promise<string> => {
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
    setStoredToken(tokenData.bearer)
    return tokenData
  }

  const getToken = () => jwt.value || getStoredToken()

  const fetchWithJwt = async <T>(endpoint: string) => {
    const token = getToken()
    if (!token) throw new Error('No JWT token available')
    return await $fetch<BaseResponse<T>>(
      `${config.public.apiBase}${endpoint}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    )
  }

  const checkToken = async (token: string): Promise<boolean> => {
    try {
      const response = await $fetch<BaseResponse<TokenStatusResponse>>(
        `${config.public.apiBase}/auth/check-token`,
        {
          method: 'POST',
          body: { token },
          headers: { 'Content-Type': 'application/json' },
        }
      )
      return response.data?.expired ?? true
    } catch (error) {
      console.error('Token check failed:', error)
      return true // Assume token is expired on error
    }
  }

  const refreshTokenIfNeeded = async () => {
    const token = getToken()
    if (!token) return false

    const isExpired = await checkToken(token)
    if (isExpired) {
      try {
        await issueSecureJwt()
        return true
      } catch (error) {
        console.error('Token refresh failed:', error)
        return false
      }
    }
    return true
  }

  return {
    issueSecureJwt,
    getToken,
    fetchWithJwt,
    jwt,
    telegramUser,
    detectTelegramUser,
    checkToken,
    refreshTokenIfNeeded,
  }
}
