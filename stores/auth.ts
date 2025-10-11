// stores/auth.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { $fetch } from 'ofetch'
import type { Ref } from 'vue'
import { useRuntimeConfig } from '#app'

export interface TelegramUser {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  language_code?: string
  is_premium?: boolean
}

interface BaseResponse<T> {
  status: string
  message?: string
  data?: T
  success?: boolean
}

interface IssueResponse {
  bearer: string
  expiresAt: number
}

interface SecureIssueRequest {
  telegramId: number
  timestamp: number
  signature: string
}

interface TokenStatusResponse {
  expired: boolean
}

export const useAuthStore = defineStore('auth', () => {
  const config = useRuntimeConfig()

  // --- state ---
  const telegramUser: Ref<TelegramUser | null> = ref(null)
  const isAuthenticated: Ref<boolean> = ref(false)

  // --- getters ---
  const displayName = computed(() => {
    if (!telegramUser.value) return 'Guest'
    return telegramUser.value.first_name ?? telegramUser.value.username ?? 'User'
  })

  // --- actions ---

  const checkToken = async (): Promise<boolean> => {
    try {
      const response = await $fetch<BaseResponse<TokenStatusResponse>>(
        `${config.public.apiBase}/api/v1/auth/check-token`,
        { 
          method: 'POST',
          credentials: 'include', // ✅ обязательно для cookie
        }
      )
      isAuthenticated.value = !response.data?.expired
      return isAuthenticated.value
    } catch (err) {
      console.error('Token check failed:', err)
      isAuthenticated.value = false
      return false
    }
  }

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
      `${config.public.apiBase}/api/v1/auth/secure-jwt`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        credentials: 'include', // ✅ cookie будет сохранён
      }
    )

    return response.data as IssueResponse
  }

  const detectTelegramUser = async (): Promise<TelegramUser | null> => {
    if (typeof window === 'undefined') return null
    try {
      const { useWebApp } = await import('vue-tg')
      const webApp = useWebApp()
      const user = webApp?.initDataUnsafe?.user
      if (!user) return null
      telegramUser.value = {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,
        language_code: user.language_code,
      }
      return telegramUser.value
    } catch (err) {
      console.error('Telegram WebApp init failed:', err)
      return null
    }
  }

  const issueSecureJwt = async (): Promise<IssueResponse> => {
    const user = telegramUser.value ?? (await detectTelegramUser())
    if (!user) throw new Error('No Telegram user detected')
    const tokenData = await requestJwt(user.id)
    isAuthenticated.value = true
    return tokenData
  }

  /**
   * 🔹 Универсальный fetch с JWT/HttpOnly cookie
   */
  const fetchWithAuth = async <T>(endpoint: string, options?: RequestInit) => {
    if (!isAuthenticated.value) throw new Error('User is not authenticated')
    return await $fetch<BaseResponse<T>>(`${config.public.apiBase}${endpoint}`, {
      credentials: 'include', // ✅ обязательно
      ...options,
    })
  }

  return {
    telegramUser,
    isAuthenticated,
    displayName,
    checkToken,
    detectTelegramUser,
    issueSecureJwt,
    fetchWithAuth,
  }
})
