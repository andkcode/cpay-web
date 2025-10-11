// stores/auth.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { $fetch } from 'ofetch'
import type { Ref } from 'vue'
import { useRuntimeConfig } from '#app'

/**
 * --- Типы и интерфейсы ---
 */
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

/**
 * --- Auth store ---
 * Безопасный, SSR-совместимый, TypeScript, Composition API
 */
export const useAuthStore = defineStore('auth', () => {
  const config = useRuntimeConfig()

  // --- state ---
  const telegramUser: Ref<TelegramUser | null> = ref(null)
  const isAuthenticated: Ref<boolean> = ref(false)
  const isInitializing: Ref<boolean> = ref(false)
  const initError: Ref<string | null> = ref(null)

  // --- getters ---
  const displayName = computed(() => {
    if (!telegramUser.value) return 'Guest'
    return telegramUser.value.first_name ?? telegramUser.value.username ?? 'User'
  })

  // --- actions ---

  /**
   * Проверка токена на сервере (HttpOnly cookie используется)
   */
  const checkToken = async (): Promise<boolean> => {
    // Only run on client
    if (typeof window === 'undefined') return false
    
    try {
      const response = await $fetch<BaseResponse<TokenStatusResponse>>(
        `${config.public.apiBase}/auth/check-token`,
        { 
          method: 'POST',
          credentials: 'include', // Important for cookies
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

  /**
   * Генерация HMAC подписи
   */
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

  /**
   * Запрос JWT на backend
   */
  const requestJwt = async (telegramId: number): Promise<IssueResponse> => {
    const timestamp = Date.now()
    const data = `${telegramId}:${timestamp}`
    const signature = await generateSignature(data, config.public.botSecret)

    const body: SecureIssueRequest = { telegramId, timestamp, signature }

    const response = await $fetch<BaseResponse<IssueResponse>>(
      `${config.public.apiBase}/auth/secure-jwt`,
      { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body,
        credentials: 'include', // Important for cookies
      }
    )

    if (!response.data) {
      throw new Error('No data received from auth endpoint')
    }

    return response.data
  }

  /**
   * Инициализация Telegram WebApp и определение пользователя
   */
  const detectTelegramUser = async (): Promise<TelegramUser | null> => {
    // SSR guard
    if (typeof window === 'undefined') {
      console.log('[Auth] SSR detected, skipping Telegram user detection')
      return null
    }

    // Return cached user if available
    if (telegramUser.value) {
      return telegramUser.value
    }

    try {
      const { useWebApp } = await import('vue-tg')
      const webApp = useWebApp()
      
      if (!webApp?.initDataUnsafe?.user) {
        console.warn('[Auth] No Telegram user data available')
        return null
      }

      const user = webApp.initDataUnsafe.user
      
      telegramUser.value = {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,
        language_code: user.language_code,
        is_premium: user.is_premium,
      }
      
      console.log('[Auth] Telegram user detected:', telegramUser.value)
      return telegramUser.value
    } catch (err) {
      console.error('[Auth] Telegram WebApp init failed:', err)
      initError.value = err instanceof Error ? err.message : 'Unknown error'
      return null
    }
  }

  /**
   * Основная функция аутентификации через Telegram
   */
  const issueSecureJwt = async (): Promise<IssueResponse | null> => {
    // SSR guard
    if (typeof window === 'undefined') {
      console.log('[Auth] SSR detected, skipping JWT issue')
      return null
    }

    // Prevent multiple simultaneous initializations
    if (isInitializing.value) {
      console.log('[Auth] Already initializing, skipping')
      return null
    }

    // Already authenticated
    if (isAuthenticated.value) {
      console.log('[Auth] Already authenticated')
      return null
    }

    try {
      isInitializing.value = true
      initError.value = null

      const user = telegramUser.value ?? (await detectTelegramUser())
      
      if (!user) {
        throw new Error('No Telegram user detected')
      }

      console.log('[Auth] Requesting JWT for user:', user.id)
      const tokenData = await requestJwt(user.id)
      
      // Токен хранится только в HttpOnly cookie
      isAuthenticated.value = true
      console.log('[Auth] JWT issued successfully')
      
      return tokenData
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Authentication failed'
      console.error('[Auth] JWT issue failed:', errorMessage)
      initError.value = errorMessage
      isAuthenticated.value = false
      return null
    } finally {
      isInitializing.value = false
    }
  }

  /**
   * Вспомогательный метод для запросов к API с JWT (HttpOnly cookie)
   */
  const fetchWithAuth = async <T>(endpoint: string, options: any = {}) => {
    if (!isAuthenticated.value) {
      throw new Error('User is not authenticated')
    }
    
    return await $fetch<BaseResponse<T>>(
      `${config.public.apiBase}${endpoint}`,
      {
        ...options,
        credentials: 'include', // Important for cookies
      }
    )
  }

  /**
   * Logout - clear state
   */
  const logout = () => {
    telegramUser.value = null
    isAuthenticated.value = false
    initError.value = null
  }

  return {
    telegramUser,
    isAuthenticated,
    isInitializing,
    initError,
    displayName,
    checkToken,
    detectTelegramUser,
    issueSecureJwt,
    fetchWithAuth,
    logout,
  }
})