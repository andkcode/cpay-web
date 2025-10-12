// composables/useWithdrawalApi.ts
import { watch } from 'vue'
import { useAuthApi } from './useAuthApi'
import { useAuthStore } from '@/stores/useAuthStore'
import { useWithdrawalStore } from '@/stores/useWithdrawalStore'
import type { Token, Chain, WithdrawalRequest, WithdrawalResult } from '@/stores/useWithdrawalStore'

interface BaseResponse<T = any> {
  status: string
  message?: string
  data?: T
  success?: boolean
  cached?: boolean
}

/**
 * useWithdrawalApi - API layer для withdrawal операций
 * 
 * @features
 * - Использует fetchWithJwt из useAuthApi (auto-refresh токена)
 * - Интегрируется с useWithdrawalStore для state management
 * - Автоматически загружает балансы при авторизации
 * - Оптимистичные обновления UI
 * - Race-safe операции
 */
export function useWithdrawalApi() {
  const { fetchWithJwt } = useAuthApi()
  const authStore = useAuthStore()
  const store = useWithdrawalStore()

  // === Auto-sync on auth state change ===
  if (process.client) {
    watch(
      () => authStore.isAuthenticated,
      async (isAuth, wasAuth) => {
        if (isAuth && !wasAuth) {
          await fetchAllTokens({ silent: true })
        } else if (!isAuth && wasAuth) {
          store.$reset()
        }
      },
      { immediate: false }
    )
  }

  // === API Methods ===

  /**
   * Fetch all tokens/balances
   * @returns Токены из store (реактивные данные)
   */
  async function fetchAllTokens(options: { force?: boolean; silent?: boolean } = {}): Promise<BaseResponse<Token[]>> {
    const { force = false, silent = false } = options

    if (!force && store.isDataFresh) {
      return { status: 'success', data: store.tokens, cached: true }
    }

    store.setTokensLoading(true)

    try {
      const response = await fetchWithJwt<Token[]>('/balance', { method: 'GET' })

      if (response.status === 'success' && response.data) {
        store.setTokens(response.data)
        return { status: 'success', data: store.tokens, cached: false }
      }

      throw new Error(response.message || 'Failed to fetch tokens')
    } catch (error: any) {
      const errorMsg = error?.message || 'Failed to fetch tokens'
      if (!silent) {
        store.setTokensError(errorMsg)
        console.error('[WithdrawalApi] fetchAllTokens error:', error)
      }
      return { status: 'error', message: errorMsg, data: [] }
    } finally {
      store.setTokensLoading(false)
    }
  }

  /**
   * Get available chains for a specific token
   */
  async function getChainsForToken(
    symbol: string,
    options: { useCache?: boolean } = {}
  ): Promise<Chain[]> {
    const { useCache = true } = options

    if (useCache) {
      const cached = store.getCachedChains(symbol)
      if (cached) return cached
    }

    store.setChainsLoading(true)

    try {
      const response = await fetchWithJwt<Chain[]>(`/tokens/${symbol}/chains`, {
        method: 'GET',
      })

      if (response.status === 'success' && Array.isArray(response.data)) {
        store.setChains(symbol, response.data)
        return response.data
      }

      throw new Error(response.message || 'No chains found')
    } catch (error: any) {
      const errorMsg = error?.message || 'Failed to fetch chains'
      store.setChainsError(errorMsg)
      console.error('[WithdrawalApi] getChainsForToken error:', error)
      return []
    } finally {
      store.setChainsLoading(false)
    }
  }

  /**
   * Create a withdrawal
   */
  async function createWithdrawal(
    tokenSymbol: string,
    chainName: string,
    amount: string,
    toAddress: string
  ): Promise<WithdrawalResult> {
    store.setWithdrawalProcessing(true)

    try {
      const response = await fetchWithJwt<any>('/withdrawals/create', {
        method: 'POST',
        body: { tokenSymbol, chainName, amount, toAddress },
      })

      if (response.status === 'success' && response.data) {
        // Optimistic update
        const amountNum = parseFloat(amount)
        if (!isNaN(amountNum)) {
          store.updateTokenBalance(tokenSymbol, -amountNum)
        }

        return {
          status: 'success',
          ...response.data,
          message: response.message || 'Withdrawal created successfully',
        }
      }

      throw new Error(response.message || 'Withdrawal failed')
    } catch (error: any) {
      const errorMsg = error?.message || 'Withdrawal request failed'
      store.setWithdrawalError(errorMsg)
      console.error('[WithdrawalApi] createWithdrawal error:', error)
      
      return {
        status: 'error',
        message: errorMsg,
      }
    } finally {
      store.setWithdrawalProcessing(false)
    }
  }

  /**
   * Refresh tokens in background
   */
  async function refreshTokensInBackground() {
    return fetchAllTokens({ force: true, silent: true })
  }

  /**
   * Clear all cached data
   */
  function clearCache() {
    store.clearChainsCache()
    store.clearErrors()
  }

  /**
   * Get tokens from store (reactive)
   */
  function getAllTokens(): Token[] {
    return store.tokens
  }

  return {
    // Main API methods
    fetchAllTokens,
    getChainsForToken,
    createWithdrawal,
    getAllTokens,

    // Utility
    refreshTokensInBackground,
    clearCache,

    // Direct store access
    store,
    
    // Reactive state getters
    isLoading: computed(() => store.isBusy),
    errorMessage: computed(() => store.tokensError || store.chainsError || store.withdrawalError),
  }
}