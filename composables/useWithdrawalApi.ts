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
 * 
 * @example
 * ```ts
 * const { fetchAllTokens, withdrawToken } = useWithdrawalApi()
 * 
 * // Fetch tokens
 * await fetchAllTokens()
 * 
 * // Withdraw
 * const result = await withdrawToken('USDT', '100', '0x...')
 * ```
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
          // User just logged in -> fetch tokens automatically
          await fetchAllTokens({ silent: true })
        } else if (!isAuth && wasAuth) {
          // User logged out -> reset store
          store.$reset()
        }
      },
      { immediate: false }
    )
  }

  // === API Methods ===

  /**
   * Fetch all tokens/balances
   * @param options.force - Force refresh even if cache is valid
   * @param options.silent - Suppress errors (useful for background refresh)
   */
  async function fetchAllTokens(options: { force?: boolean; silent?: boolean } = {}) {
    const { force = false, silent = false } = options

    // Skip if cache is fresh and not forced
    if (!force && store.isDataFresh) {
      return { status: 'success', data: store.tokens, cached: true }
    }

    store.setTokensLoading(true)

    try {
      const response = await fetchWithJwt<Token[]>('/balance', { method: 'GET' })

      if (response.status === 'success' && response.data) {
        store.setTokens(response.data)
        return { status: 'success', data: response.data, cached: false }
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
   * @param symbol - Token symbol (e.g. 'USDT')
   * @param options.useCache - Use cached chains if available
   */
  async function getChainsForToken(
    symbol: string,
    options: { useCache?: boolean } = {}
  ): Promise<BaseResponse<Chain[]>> {
    const { useCache = true } = options

    // Return cached if available and allowed
    if (useCache) {
      const cached = store.getCachedChains(symbol)
      if (cached) {
        return { status: 'success', data: cached, cached: true }
      }
    }

    store.setChainsLoading(true)

    try {
      const response = await fetchWithJwt<Chain[]>(`/tokens/${symbol}/chains`, {
        method: 'GET',
      })

      if (response.status === 'success' && Array.isArray(response.data)) {
        store.setChains(symbol, response.data)
        return { status: 'success', data: response.data, cached: false }
      }

      throw new Error(response.message || 'No chains found')
    } catch (error: any) {
      const errorMsg = error?.message || 'Failed to fetch chains'
      store.setChainsError(errorMsg)
      console.error('[WithdrawalApi] getChainsForToken error:', error)
      return { status: 'error', message: errorMsg, data: [] }
    } finally {
      store.setChainsLoading(false)
    }
  }

  /**
   * Create a withdrawal
   * @param request - Withdrawal request data
   */
  async function createWithdrawal(
    request: WithdrawalRequest
  ): Promise<WithdrawalResult> {
    const { tokenSymbol, chainName, amount, toAddress } = request

    store.setWithdrawalProcessing(true)

    try {
      const response = await fetchWithJwt<WithdrawalResult>('/withdrawals/create', {
        method: 'POST',
        body: { tokenSymbol, chainName, amount, toAddress },
      })

      if (response.status === 'success' && response.data) {
        // Optimistic update: reduce available balance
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
   * Full withdrawal flow:
   * 1. Get chains for token
   * 2. Use first available chain
   * 3. Create withdrawal
   * 
   * @param tokenSymbol - Token symbol (e.g. 'USDT')
   * @param amount - Amount to withdraw
   * @param toAddress - Destination address
   * @param options.chainName - Specific chain (optional, uses first available if not provided)
   */
  async function withdrawToken(
    tokenSymbol: string,
    amount: string,
    toAddress: string,
    options: { chainName?: string } = {}
  ): Promise<WithdrawalResult> {
    const { chainName } = options

    try {
      // Validate amount
      const amountNum = parseFloat(amount)
      if (isNaN(amountNum) || amountNum <= 0) {
        return {
          status: 'error',
          message: 'Invalid withdrawal amount',
        }
      }

      // Check token exists and has sufficient balance
      const token = store.getTokenBySymbol.value(tokenSymbol)
      if (!token) {
        return {
          status: 'error',
          message: `Token ${tokenSymbol} not found`,
        }
      }

      if (token.available < amountNum) {
        return {
          status: 'error',
          message: `Insufficient balance. Available: ${token.available}`,
        }
      }

      if (amountNum < token.minWithdrawal) {
        return {
          status: 'error',
          message: `Amount below minimum withdrawal (${token.minWithdrawal})`,
        }
      }

      // Get chain (use provided or fetch first available)
      let targetChain = chainName

      if (!targetChain) {
        const chainsResponse = await getChainsForToken(tokenSymbol)
        
        if (chainsResponse.status !== 'success' || !chainsResponse.data?.length) {
          return {
            status: 'error',
            message: 'No chains available for this token',
          }
        }

        // Use first active chain
        const activeChain = chainsResponse.data.find(c => c.isActive !== false)
        targetChain = activeChain?.name || chainsResponse.data[0].name
      }

      if (!targetChain) {
        return {
          status: 'error',
          message: 'Could not determine chain for withdrawal',
        }
      }

      // Execute withdrawal
      return await createWithdrawal({
        tokenSymbol,
        chainName: targetChain,
        amount,
        toAddress,
      })
    } catch (error: any) {
      console.error('[WithdrawalApi] withdrawToken error:', error)
      return {
        status: 'error',
        message: error?.message || 'Withdrawal flow failed',
      }
    }
  }

  /**
   * Refresh tokens in background (silent, no loading states)
   * Useful for periodic updates without disrupting UI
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

  return {
    // Main API methods
    fetchAllTokens,
    getChainsForToken,
    createWithdrawal,
    withdrawToken,

    // Utility
    refreshTokensInBackground,
    clearCache,

    // Direct store access (for reactive data)
    store,
  }
}