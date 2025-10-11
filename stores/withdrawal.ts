// ~/stores/withdrawal.ts
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useRuntimeConfig } from '#app'
import { useAuthApi } from '~/composables/useAuthApi'

/**
 * ============================================
 * TYPES
 * ============================================
 */

export interface ApiResponse<T> {
  status: 'success' | 'error'
  message?: string
  data?: T
}

export interface Token {
  symbol: string
  available: number
  locked: number
  icon: string
  imageBase64?: string
  imageType?: string
  withdrawalFee: number
  minWithdrawal: number
  decimals: number
}

export interface Chain {
  name: string
  symbol: string
  networkType: string
}

export interface WithdrawalRequest {
  tokenSymbol: string
  chainName: string
  amount: string
  toAddress: string
}

export interface WithdrawalResponse {
  id: string
  txHash: string
  status: string
  createdAt: string
}

/**
 * ============================================
 * PINIA STORE
 * ============================================
 */

export const useWithdrawalStore = defineStore('withdrawal', () => {
  const config = useRuntimeConfig()
  const { issueSecureJwt } = useAuthApi()

  /**
   * =====================
   * STATE
   * =====================
   */
  const tokens = ref<Token[]>([])
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)
  const selectedToken = ref<Token | null>(null)
  const chains = ref<Chain[]>([])
  const lastWithdrawal = ref<WithdrawalResponse | null>(null)

  /**
   * =====================
   * GETTERS
   * =====================
   */
  const availableTokens = computed(() =>
    tokens.value.filter((t) => t.available > 0)
  )

  const hasError = computed(() => !!errorMessage.value)
  const isReady = computed(() => !isLoading.value && tokens.value.length > 0)

  /**
   * =====================
   * ACTIONS
   * =====================
   */

  /**
   * Обертка для безопасных запросов с JWT
   * ⚠️ ВАЖНО: токен не хранится в LocalStorage, только HttpOnly cookie.
   */
  const authFetch = async <T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> => {
    try {
      const token = (await issueSecureJwt()).bearer
      const response = await $fetch<ApiResponse<T>>(`${config.public.apiBase}${endpoint}`, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      })
      return response
    } catch (err: any) {
      console.error('API fetch error:', err)
      return {
        status: 'error',
        message: err?.message || 'API request failed',
      }
    }
  }

  /**
   * Получить все токены пользователя (балансы)
   */
  const fetchTokens = async () => {
    isLoading.value = true
    errorMessage.value = null
    try {
      const res = await authFetch<Record<string, Token>>(`${config.public.apiBase}/api/v1/balance`, {
        method: 'GET',
      })
      if (res.status === 'success' && res.data) {
        // Конвертируем объект токенов в массив
        tokens.value = Object.values(res.data)
      } else {
        errorMessage.value = res.message || 'Failed to fetch balances'
      }
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Получить доступные цепочки для токена
   */
  const fetchChainsForToken = async (symbol: string) => {
    isLoading.value = true
    errorMessage.value = null
    try {
      const res = await authFetch<Chain[]>(`${config.public.apiBase}/api/v1/tokens/${symbol}/chains`, {
        method: 'GET',
      })

      if (res.status === 'success' && Array.isArray(res.data)) {
        chains.value = res.data
      } else {
        errorMessage.value = res.message || 'No chains found for token'
        chains.value = []
      }
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Создание вывода средств
   */
  const createWithdrawal = async (payload: WithdrawalRequest) => {
    isLoading.value = true
    errorMessage.value = null
    try {
      const res = await authFetch<WithdrawalResponse>(
        `${config.public.apiBase}/api/v1/withdrawals/create`,
        {
          method: 'POST',
          body: payload,
        }
      )

      if (res.status === 'success' && res.data) {
        lastWithdrawal.value = res.data
        return res
      } else {
        errorMessage.value = res.message || 'Withdrawal failed'
        return res
      }
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Полный поток: получить цепочки → выбрать первую → создать вывод
   */
  const withdrawToken = async (
    tokenSymbol: string,
    amount: string,
    toAddress: string
  ): Promise<ApiResponse<WithdrawalResponse>> => {
    await fetchChainsForToken(tokenSymbol)

    if (!chains.value.length) {
      return { status: 'error', message: 'No chains found for token' }
    }

    const chainName = chains.value[0].name || chains.value[0].symbol

    return await createWithdrawal({
      tokenSymbol,
      chainName,
      amount,
      toAddress,
    })
  }

  /**
   * Очистить состояние (например, после успешного вывода или logout)
   */
  const reset = () => {
    tokens.value = []
    chains.value = []
    lastWithdrawal.value = null
    selectedToken.value = null
    errorMessage.value = null
  }

  /**
   * ⚠️ ВАЖНО:
   * Никогда не храните приватные ключи, seed-фразы или access токены в state или localStorage.
   * Все авторизационные данные должны храниться только на серверной стороне в HttpOnly cookie.
   * Это защищает от XSS-атак и утечек при компрометации фронтенда.
   */

  return {
    // state
    tokens,
    selectedToken,
    chains,
    lastWithdrawal,
    isLoading,
    errorMessage,

    // getters
    availableTokens,
    hasError,
    isReady,

    // actions
    fetchTokens,
    fetchChainsForToken,
    createWithdrawal,
    withdrawToken,
    reset,
  }
})
