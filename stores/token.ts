// stores/token.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Ref } from 'vue'
import { useAuthApi } from '~/composables/useAuthApi'
import { useRuntimeConfig } from '#app'

/**
 * Интерфейсы для токенов и цепочек
 */
export interface Token {
  id: number
  symbol: string
  name: string
  decimals: number
  minDeposit: number
  price: number
  changePrice: number
  withdrawalFee: number
  imageBase64?: string
  imageType?: string
  minWithdrawal: number
}

export interface Chain {
  id: number
  name: string
  fullName: string
  symbol: string
  networkId: string
  imageBase64?: string
  imageType?: string
  isTestnet: boolean
}

/**
 * Типизированные ответы от backend
 */
interface ChainResponse {
  data: Chain[]
  status: string
  message?: string
}

interface TokenResponse {
  id: number
  symbol: string
  name: string
  decimals: number
  minDeposit: number
  price: number
  changePrice: number
  withdrawalFee: number
  imageBase64?: string
  imageType?: string
  minWithdrawal: number
}

export const useTokenStore = defineStore('token', () => {
  const authApi = useAuthApi()
  const config = useRuntimeConfig()

  // -------------------------
  // State
  // -------------------------
  const tokens: Ref<Token[]> = ref([]) // Список токенов
  const chains: Ref<Record<string, Chain[]>> = ref({}) // chains[tokenSymbol] = Chain[]
  const isLoadingTokens: Ref<boolean> = ref(false)
  const isLoadingChains: Ref<Record<string, boolean>> = ref({})

  // -------------------------
  // Getters (computed)
  // -------------------------
  const tokenMap = computed(() => {
    const map: Record<string, Token> = {}
    tokens.value.forEach((t) => (map[t.symbol] = t))
    return map
  })

  // -------------------------
  // Actions
  // -------------------------
  /**
   * Получение всех токенов с backend
   * Безопасно, использует HttpOnly cookie для авторизации
   */
  const fetchAllTokens = async (): Promise<Token[]> => {
    if (tokens.value.length) return tokens.value // кешируем локально
    isLoadingTokens.value = true
    try {
      // authApi.fetchWithJwt автоматически использует ваш composable
      const res = await authApi.fetchWithJwt<{ data: Token[] }>(
        `${config.public.apiBase}/api/v1/tokens`
      )
      tokens.value = res.data || []
      return tokens.value
    } catch (err) {
      console.error('Failed to fetch tokens', err)
      return []
    } finally {
      isLoadingTokens.value = false
    }
  }

  /**
   * Получение цепочек для конкретного токена
   */
  const fetchChainsForToken = async (symbol: string): Promise<Chain[]> => {
    if (chains.value[symbol]) return chains.value[symbol] // кешируем
    isLoadingChains.value[symbol] = true
    try {
      const res = await authApi.fetchWithJwt<ChainResponse>(
        `${config.public.apiBase}/api/v1/tokens/${symbol}/chains`
      )
      chains.value[symbol] = res.data || []
      return chains.value[symbol]
    } catch (err) {
      console.error(`Failed to fetch chains for token ${symbol}`, err)
      return []
    } finally {
      isLoadingChains.value[symbol] = false
    }
  }

  /**
   * Получение информации о токене по id
   */
  const fetchTokenById = async (id: number): Promise<Token | null> => {
    try {
      const res = await authApi.fetchWithJwt<{ data: TokenResponse }>(
        `${config.public.apiBase}/api/v1/tokens/${id}`
      )
      return res.data || null
    } catch (err) {
      console.error(`Failed to fetch token ${id}`, err)
      return null
    }
  }

  // -------------------------
  // Возврат state, getters и actions
  // -------------------------
  return {
    tokens,
    chains,
    isLoadingTokens,
    isLoadingChains,
    tokenMap,
    fetchAllTokens,
    fetchChainsForToken,
    fetchTokenById,
  }
})
