// stores/useTokenStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useTokenApi, type Token, type Chain } from '@/composables/useTokenApi'

const CACHE_TTL = 60_000 // 1 minute
const STORAGE_KEY = 'assets'

interface CachedAssets {
  tokens: Record<string, Token>
  tokenChains: Record<string, Chain[]>
  lastFetched: number
}

export const useTokenStore = defineStore('token', () => {
  const auth = useAuthStore()
  const { getAllTokens, getChainsForToken, getTokenById } = useTokenApi()

  // ─── State ──────────────────────────────────────────────
  const tokens = ref<Record<string, Token>>({})
  const tokenChains = ref<Record<string, Chain[]>>({})
  const isLoadingTokens = ref(false)
  const isLoadingChains = ref(false)
  const tokensError = ref<string | null>(null)
  const chainsError = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  // ─── Load from localStorage on init ──────────────────────
  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(STORAGE_KEY)
    if (cached) {
      try {
        const parsed: CachedAssets = JSON.parse(cached)
        if (Date.now() - parsed.lastFetched < CACHE_TTL) {
          tokens.value = parsed.tokens
          tokenChains.value = parsed.tokenChains
          lastFetched.value = parsed.lastFetched
        }
      } catch (err) {
        console.warn('[TokenStore] Failed to parse localStorage cache:', err)
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }

  // ─── Watchers ────────────────────────────────────────────
  // Persist tokens and chains to localStorage
  watch(
    [tokens, tokenChains, lastFetched],
    ([t, chains, time]) => {
      if (!time || typeof window === 'undefined') return
      const data: CachedAssets = { tokens: t, tokenChains: chains, lastFetched: time }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    },
    { deep: true }
  )

  // Clear store when user logs out
  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) clearTokens()
    }
  )

  // ─── Computed ────────────────────────────────────────────
  const hasTokens = computed(() => Object.keys(tokens.value).length > 0)
  const isCacheValid = computed(() =>
    lastFetched.value ? Date.now() - lastFetched.value < CACHE_TTL : false
  )
  const allTokens = computed(() => Object.values(tokens.value))
  const tokenSymbols = computed(() => Object.keys(tokens.value))

  // ─── Helpers ─────────────────────────────────────────────
  function getToken(symbol: string): Token | null {
    return tokens.value[symbol] || null
  }

  function getTokenBySymbol(symbol: string): Token | null {
    return getToken(symbol)
  }

  function getTokenIcon(symbol: string): string {
    const token = getTokenBySymbol(symbol)
    if (!token) return '/token/default-token.jpg'

    return token.imageBase64 && token.imageType
      ? `data:${token.imageType};base64,${token.imageBase64}`
      : '/token/default-token.jpg'
  }

  function getChainIcon(chain: Chain): string {
    return chain.imageBase64 && chain.imageType
      ? `data:${chain.imageType};base64,${chain.imageBase64}`
      : '/chain/default-chain.jpg'
  }

  function hasToken(symbol: string): boolean {
    return !!tokens.value[symbol]
  }

  function getTokenChains(symbol: string): Chain[] | null {
    return tokenChains.value[symbol] || null
  }

  function invalidateCache() {
    lastFetched.value = null
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  function setLoadingTokens(loading: boolean) {
    isLoadingTokens.value = loading
  }

  function setLoadingChains(loading: boolean) {
    isLoadingChains.value = loading
  }

  function setChainsError(error: string | null) {
    chainsError.value = error
  }

  function setTokensError(error: string | null) {
    tokensError.value = error
  }

  // ─── Actions ─────────────────────────────────────────────
  async function fetchTokens(options?: { force?: boolean }) {
    const force = options?.force ?? false
    if (!force && hasTokens.value && isCacheValid.value) return allTokens.value

    if (!auth.isAuthenticated) {
      const err = 'Not authenticated'
      tokensError.value = err
      throw new Error(err)
    }

    try {
      isLoadingTokens.value = true
      tokensError.value = null

      const list = await getAllTokens()
      tokens.value = Object.fromEntries(list.map((t) => [t.symbol, t]))
      lastFetched.value = Date.now()
      return list
    } catch (err: any) {
      console.error('[TokenStore] fetchTokens failed:', err)
      const message = err?.message || 'Failed to fetch tokens'
      tokensError.value = message
      throw err
    } finally {
      isLoadingTokens.value = false
    }
  }

  async function refreshTokens(): Promise<Token[]> {
    return fetchTokens({ force: true })
  }

  async function fetchChains(symbol: string): Promise<Chain[]> {
    if (tokenChains.value[symbol]) return tokenChains.value[symbol]

    try {
      isLoadingChains.value = true
      chainsError.value = null

      const chains = await getChainsForToken(symbol)
      tokenChains.value[symbol] = chains
      lastFetched.value = Date.now()
      return chains
    } catch (err: any) {
      console.error('[TokenStore] fetchChains failed:', err)
      chainsError.value = err?.message || 'Failed to fetch chains'
      throw err
    } finally {
      isLoadingChains.value = false
    }
  }

  async function fetchTokenById(id: number): Promise<Token | null> {
    const existing = Object.values(tokens.value).find((t) => t.id === id)
    if (existing) return existing

    try {
      const token = await getTokenById(id)
      if (token) tokens.value[token.symbol] = token
      lastFetched.value = Date.now()
      return token
    } catch (err: any) {
      console.error('[TokenStore] fetchTokenById failed:', err)
      throw err
    }
  }

  function updateToken(symbol: string, updated: Partial<Token>) {
    const existing = tokens.value[symbol]
    if (!existing) return
    tokens.value[symbol] = { ...existing, ...updated }
    lastFetched.value = Date.now()
  }

  function clearTokens() {
    tokens.value = {}
    tokenChains.value = {}
    tokensError.value = null
    lastFetched.value = null
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  // ─── Return ──────────────────────────────────────────────
  return {
    // state
    tokens,
    tokenChains,
    isLoadingTokens,
    tokensError,
    isLoadingChains,
    chainsError,
    lastFetched,

    // computed
    allTokens,
    tokenSymbols,
    hasTokens,
    isCacheValid,

    // helpers
    getToken,
    getTokenBySymbol,
    hasToken,
    getTokenChains,
    getTokenIcon,
    setLoadingChains,
    setChainsError,
    getChainIcon,
    invalidateCache,
    setLoadingTokens,
    setTokensError,
    updateToken,

    // actions
    fetchTokens,
    refreshTokens,
    fetchChains,
    fetchTokenById,
    clearTokens,
  }
})
