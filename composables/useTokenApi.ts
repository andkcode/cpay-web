// composables/useTokenApi.ts
import { ref } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'

/**
 * ====== Original interfaces (names MUST NOT change) ======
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
  // Дополнительные поля которые могли использоваться (не менять имена)
  imageUrl?: string
  [key: string]: unknown
}

export interface Chain {
  id: number
  name: string
  fullName: string
  networkId: string
  imageBase64?: string
  imageType?: string
  isTestnet: boolean
  [key: string]: unknown
}

/**
 * Generic shape of API response used in this project.
 * Не менять имя BaseResponse, чтобы легко совместить с существующими fetchWithJwt ожиданиями.
 */
interface BaseResponse<T = any> {
  status: string
  data: T
  message?: string
}

/**
 * Типы конкретных ответов (оставляем имена для совместимости)
 */
interface ChainResponse extends BaseResponse<Chain[]> {}
interface TokenResponse extends BaseResponse<Token> {}
type TokenListResponse = BaseResponse<Token[]>

/**
 * Centralized API composable for tokens.
 * Не менять имён функций: getAllTokens, getChainsForToken, getTokenById
 */
export function useTokenApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  // Простая обёртка для централизованной обработки ошибок API в этом слое.
  async function handleApiCall<T>(promise: Promise<BaseResponse<T>>): Promise<T> {
    try {
      const res = await promise
      // В некоторых реализациях backend может возвращать status !== 'success'
      if (!res || (res.status && res.status !== 'success' && res.status !== 'ok')) {
        // Поддерживаем существующую логику — бросаем с читаемым сообщением
        throw new Error(res?.message || 'API returned non-success status')
      }
      return res.data
    } catch (err) {
      // Корректно пробрасываем ошибку дальше, сохраняя тип и сообщение
      // Можно расширить логирование/telemetry здесь
      throw err
    }
  }

  async function ensureAuth() {
    if (!isAuthenticated?.value) {
      throw new Error('Not authenticated')
    }
  }

  /**
   * Fetch all available tokens
   * Возвращает Token[]
   */
  async function getAllTokens(): Promise<Token[]> {
    await ensureAuth()
    const promise = fetchWithJwt<TokenListResponse>('/tokens', { method: 'GET' })
    return handleApiCall(promise)
  }

  /**
   * Fetch chains available for a specific token symbol
   * Возвращает Chain[]
   */
  async function getChainsForToken(symbol: string): Promise<Chain[]> {
    await ensureAuth()
    const safeSymbol = encodeURIComponent(symbol)
    const promise = fetchWithJwt<ChainResponse>(`/tokens/${safeSymbol}/chains`, { method: 'GET' })
    return handleApiCall(promise)
  }

  /**
   * Fetch a single token by ID
   * Возвращает Token | null
   */
  async function getTokenById(id: number): Promise<Token | null> {
    await ensureAuth()
    const promise = fetchWithJwt<TokenResponse>(`/tokens/${id}`, { method: 'GET' })
    const data = await handleApiCall(promise)
    return data ?? null
  }

  return { getAllTokens, getChainsForToken, getTokenById }
}
