// stores/useTokenStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useTokenApi, type Token, type Chain } from '@/composables/useTokenApi'

const CACHE_TTL = 60_000 // 1 минута

export const useTokenStore = defineStore('token', () => {
  const auth = useAuthStore()
  const { getAllTokens, getChainsForToken, getTokenById } = useTokenApi()

  // ===== State =====
  const tokens = ref<Record<string, Token>>({})
  const tokenChains = ref<Record<string, Chain[]>>({})
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  // ===== Computed =====
  const hasTokens = computed(() => Object.keys(tokens.value).length > 0)
  const isCacheValid = computed(() =>
    lastFetched.value ? Date.now() - lastFetched.value < CACHE_TTL : false
  )

  const allTokens = computed(() => Object.values(tokens.value))

  // ===== Watchers =====
  // Автоматическая очистка при logout
  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) clear()
    }
  )

  // ===== Actions =====

  /**
   * Fetch all tokens with caching
   */
  async function fetchTokens(options?: { force?: boolean }) {
    const force = options?.force ?? false

    if (!force && hasTokens.value && isCacheValid.value) {
      return allTokens.value
    }

    if (!auth.isAuthenticated) {
      error.value = 'Not authenticated'
      throw new Error('Not authenticated')
    }

    try {
      isLoading.value = true
      error.value = null

      const list = await getAllTokens()
      tokens.value = Object.fromEntries(list.map((t) => [t.symbol, t]))
      lastFetched.value = Date.now()

      return list
    } catch (err: any) {
      console.error('[TokenStore] fetchTokens failed:', err)
      error.value = err?.message || 'Failed to fetch tokens'
      throw err
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Fetch chains for a specific token
   */
  async function fetchChains(symbol: string): Promise<Chain[]> {
    if (tokenChains.value[symbol]) return tokenChains.value[symbol]

    try {
      const chains = await getChainsForToken(symbol)
      tokenChains.value[symbol] = chains
      return chains
    } catch (err: any) {
      console.error('[TokenStore] fetchChains failed:', err)
      throw err
    }
  }

  /**
   * Fetch a single token by ID
   */
  async function fetchTokenById(id: number): Promise<Token | null> {
    const existing = Object.values(tokens.value).find((t) => t.id === id)
    if (existing) return existing

    const token = await getTokenById(id)
    if (token) tokens.value[token.symbol] = token
    return token
  }

  /**
   * Clear store (used on logout)
   */
  function clear() {
    tokens.value = {}
    tokenChains.value = {}
    error.value = null
    lastFetched.value = null
  }

  return {
    // state
    tokens,
    tokenChains,
    isLoading,
    error,
    lastFetched,

    // computed
    allTokens,
    hasTokens,
    isCacheValid,

    // actions
    fetchTokens,
    fetchChains,
    fetchTokenById,
    clear,
  }
})
