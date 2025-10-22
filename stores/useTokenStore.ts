// stores/useTokenStore.ts
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useTokenApi, type Token, type Chain } from '@/composables/useTokenApi'

export const useTokenStore = defineStore('token', {
  state: (): {
    tokens: Record<string, Token>
    tokenChains: Record<string, Chain[]>
    isLoadingTokens: boolean
    isLoadingChains: boolean
    tokensError: string | null
    chainsError: string | null
    lastFetched: number | null
  } => ({
    tokens: {},
    tokenChains: {},
    isLoadingTokens: false,
    isLoadingChains: false,
    tokensError: null,
    chainsError: null,
    lastFetched: null,
  }),

  getters: {
    allTokens(state): Token[] {
      return Object.values(state.tokens)
    },
    hasTokens(state): boolean {
      return Object.keys(state.tokens).length > 0
    },
    tokenSymbols(state): string[] {
      return Object.keys(state.tokens)
    },
    // Fixed: Create unique keys using chainId instead of name to prevent collisions
    chainMap(state): Record<string, Chain> {
      const map: Record<string, Chain> = {}
      for (const chains of Object.values(state.tokenChains)) {
        for (const ch of chains) {
          // Use chain ID as key for uniqueness
          map[ch.id.toString()] = ch
          // Also map by name for backward compatibility, but last write wins
          map[ch.name] = ch
        }
      }
      return map
    },
  },

  actions: {
    setLoadingTokens(loading: boolean) {
      this.isLoadingTokens = loading
    },
    setLoadingChains(loading: boolean) {
      this.isLoadingChains = loading
    },
    setTokensError(error: string | null) {
      this.tokensError = error
    },
    setChainsError(error: string | null) {
      this.chainsError = error
    },
    invalidateCache() {
      this.lastFetched = null
    },

    getToken(symbol: string): Token | null {
      return this.tokens[symbol] ?? null
    },

    getTokenBySymbol(symbol: string): Token | null {
      return this.getToken(symbol)
    },

    getTokenByIdStore(id: number): Token | null {
      return Object.values(this.tokens).find((t) => t.id === id) ?? null
    },

    hasToken(symbol: string): boolean {
      return !!this.tokens[symbol]
    },

    getTokenChains(symbol: string): Chain[] | null {
      return this.tokenChains[symbol] ?? null
    },

    // Fixed: Added optional tokenSymbol parameter for more precise chain lookup
    getChainByName(name: string, tokenSymbol?: string): Chain | null {
      // If token symbol provided, search in that token's chains first
      if (tokenSymbol && this.tokenChains[tokenSymbol]) {
        const chain = this.tokenChains[tokenSymbol].find(ch => ch.name === name)
        if (chain) return chain
      }
      // Fallback to global chainMap
      return this.chainMap[name] ?? null
    },

    // New: Get chain by ID for more precise lookups
    getChainById(id: number, tokenSymbol?: string): Chain | null {
      if (tokenSymbol && this.tokenChains[tokenSymbol]) {
        const chain = this.tokenChains[tokenSymbol].find(ch => ch.id === id)
        if (chain) return chain
      }
      return this.chainMap[id.toString()] ?? null
    },

    getTokenIcon(symbol: string): string {
      const token = this.getTokenBySymbol(symbol)
      if (!token) return '/token/default-token.jpg'

      if (token.imageBase64 && token.imageType) {
        return `data:${token.imageType};base64,${token.imageBase64}`
      }

      if (token.imageUrl) {
        const runtime = useRuntimeConfig()
        return `${runtime.public.tokenImagesBase}${token.imageUrl}`
      }

      return '/token/default-token.jpg'
    },

    getChainIcon(name: string): string {
      const chain = this.getChainByName(name)
      if (!chain) return '/chain/default-chain.png'
      return chain.imageBase64 && chain.imageType
        ? `data:${chain.imageType};base64,${chain.imageBase64}`
        : '/chain/default-chain.png'
    },

    updateToken(symbol: string, updated: Partial<Token>) {
      const existing = this.tokens[symbol]
      if (!existing) return
      this.tokens = { ...this.tokens, [symbol]: { ...existing, ...updated } }
      this.lastFetched = Date.now()
    },

    clearTokens() {
      this.tokens = {}
      this.tokenChains = {}
      this.tokensError = null
      this.chainsError = null
      this.lastFetched = null
    },

    async fetchTokens(options?: { force?: boolean }): Promise<Token[]> {
      const force = options?.force ?? false
      if (!force && this.hasTokens) {
        return this.allTokens
      }

      const auth = useAuthStore()
      if (!auth.isAuthenticated) {
        const err = 'Not authenticated'
        this.tokensError = err
        throw new Error(err)
      }

      const api = useTokenApi()
      try {
        this.setLoadingTokens(true)
        this.setTokensError(null)

        const list = await api.getAllTokens()
        this.tokens = Object.fromEntries(list.map((t) => [t.symbol, t]))
        this.lastFetched = Date.now()

        return list
      } catch (err: unknown) {
        console.error('[TokenStore] fetchTokens failed:', err)
        this.tokensError = (err as Error)?.message ?? 'Failed to fetch tokens'
        throw err
      } finally {
        this.setLoadingTokens(false)
      }
    },

    async refreshTokens(): Promise<Token[]> {
      return this.fetchTokens({ force: true })
    },

    // Fixed: Added force option and better error handling
    async fetchChains(symbol: string, options?: { force?: boolean }): Promise<Chain[]> {
      const force = options?.force ?? false
      
      // Return cached chains unless force refresh
      if (!force && this.tokenChains[symbol]) {
        return this.tokenChains[symbol]
      }

      const api = useTokenApi()
      try {
        this.setLoadingChains(true)
        this.setChainsError(null)

        const chains = await api.getChainsForToken(symbol)
        
        // Validate response
        if (!Array.isArray(chains)) {
          throw new Error(`Invalid chains response for ${symbol}: expected array`)
        }

        // Update chains immutably
        this.tokenChains = { ...this.tokenChains, [symbol]: chains }
        this.lastFetched = Date.now()

        console.log(`[TokenStore] Fetched ${chains.length} chains for ${symbol}:`, chains)

        return chains
      } catch (err: unknown) {
        console.error(`[TokenStore] fetchChains failed for ${symbol}:`, err)
        this.chainsError = (err as Error)?.message ?? 'Failed to fetch chains'
        // Clear failed cache entry
        const { [symbol]: _, ...rest } = this.tokenChains
        this.tokenChains = rest
        throw err
      } finally {
        this.setLoadingChains(false)
      }
    },

    // New: Refresh chains for a specific token
    async refreshChains(symbol: string): Promise<Chain[]> {
      return this.fetchChains(symbol, { force: true })
    },

    async fetchTokenById(id: number): Promise<Token | null> {
      const existing = this.getTokenByIdStore(id)
      if (existing) return existing

      const api = useTokenApi()
      try {
        const token = await api.getTokenById(id)
        if (token) {
          this.tokens = { ...this.tokens, [token.symbol]: token }
          this.lastFetched = Date.now()
        }
        return token
      } catch (err: unknown) {
        console.error('[TokenStore] fetchTokenById failed:', err)
        throw err
      }
    },
  },

  persist: {
    key: 'token-store',
    paths: ['tokens', 'tokenChains', 'lastFetched'],
  },
})