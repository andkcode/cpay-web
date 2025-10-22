// stores/useTokenStore.ts
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useTokenApi, type Token, type Chain } from '@/composables/useTokenApi'

/**
 * NOTE:
 * - Сохраняем все исходные имена state/getters/actions/helpers (как требовалось).
 * - Перевёл store в options-style (state/getters/actions) для ясной структуры enterprise-grade.
 * - Добавил строгие типы в state и методах.
 */

export const useTokenStore = defineStore('token', {
  state: (): {
    tokens: Record<string, Token>
    tokenChains: Record<string, Chain[]>
    isLoadingTokens: boolean
    isLoadingChains: boolean
    tokensError: string | null
    chainsError: string | null
    lastFetched: number | null
    // internal derived map for quick lookup by chain name
    chainMap: Record<string, Chain>
  } => ({
    tokens: {},
    tokenChains: {},
    isLoadingTokens: false,
    isLoadingChains: false,
    tokensError: null,
    chainsError: null,
    lastFetched: null,
    chainMap: {},
  }),

  getters: {
    // Короткие именованные геттеры — не меняем названия, только реализуем через this
    allTokens(state): Token[] {
      return Object.values(state.tokens)
    },
    hasTokens(state): boolean {
      return Object.keys(state.tokens).length > 0
    },
    tokenSymbols(state): string[] {
      return Object.keys(state.tokens)
    },
    // chainMap возвращается как реактивное поле state.chainMap
    chainMap: (state) => state.chainMap,
  },

  actions: {
    // ---- Internal helpers ----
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

    // ---- Simple helpers (имена не менять) ----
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

    getChainByName(name: string): Chain | null {
      return this.chainMap[name] ?? null
    },

    getTokenIcon(symbol: string): string {
      const token = this.getTokenBySymbol(symbol)
      if (!token) return '/token/default-token.jpg'

      if (token.imageBase64 && token.imageType) {
        return `data:${token.imageType};base64,${token.imageBase64}`
      }

      if (token.imageUrl) {
        // useRuntimeConfig вызываем динамически (ниже) — чтобы не ломать SSR
        const runtime = useRuntimeConfig()
        return `${runtime.public.tokenImagesBase}${token.imageUrl}`
      }

      return '/token/default-token.jpg'
    },

    getChainIcon(symbol: string): string {
      const chain = this.getChainByName(symbol)
      if (!chain) return '/chain/default-chain.png'
      return chain.imageBase64 && chain.imageType
        ? `data:${chain.imageType};base64,${chain.imageBase64}`
        : '/chain/default-chain.png'
    },

    updateToken(symbol: string, updated: Partial<Token>) {
      const existing = this.tokens[symbol]
      if (!existing) return
      // merge immutably for reactivity
      this.tokens = { ...this.tokens, [symbol]: { ...existing, ...updated } }
      this.lastFetched = Date.now()
    },

    clearTokens() {
      this.tokens = {}
      this.tokenChains = {}
      this.tokensError = null
      this.chainsError = null
      this.lastFetched = null
      this.chainMap = {}
    },

    // ---- Async actions (все ошибки типизированы и централизованно логируются) ----
    /**
     * fetchTokens(options?: { force?: boolean }): Promise<Token[]>
     * - сохраняем имя функции
     * - логика: если уже есть токены и force !== true -> возвращаем кэш
     */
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
        // Normalize into map by symbol preserving original Token objects
        this.tokens = Object.fromEntries(list.map((t) => [t.symbol, t]))
        this.lastFetched = Date.now()

        // Update chainMap if tokenChains already present (no change to tokenChains here)
        // but keep chainMap consistent: iterate tokenChains
        this.rebuildChainMap()

        return list
      } catch (err: unknown) {
        // централизованный лог
        // eslint-disable-next-line no-console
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

    /**
     * fetchChains(symbol: string): Promise<Chain[]>
     * - сохраняем имя и поведение
     * - кешируем результат per-symbol
     */
    async fetchChains(symbol: string): Promise<Chain[]> {
      if (this.tokenChains[symbol]) {
        return this.tokenChains[symbol]
      }

      const api = useTokenApi()
      try {
        this.setLoadingChains(true)
        this.setChainsError(null)

        const chains = await api.getChainsForToken(symbol)
        // immutably set
        this.tokenChains = { ...this.tokenChains, [symbol]: chains }
        this.lastFetched = Date.now()

        // обновляем chainMap (быстрый lookup по имени)
        for (const ch of chains) {
          this.chainMap = { ...this.chainMap, [ch.name]: ch }
        }

        return chains
      } catch (err: unknown) {
        // eslint-disable-next-line no-console
        console.error('[TokenStore] fetchChains failed:', err)
        this.chainsError = (err as Error)?.message ?? 'Failed to fetch chains'
        throw err
      } finally {
        this.setLoadingChains(false)
      }
    },

    /**
     * fetchTokenById(id: number): Promise<Token | null>
     * - ищем в локальном кеше, если нет — запрашиваем у API и добавляем
     */
    async fetchTokenById(id: number): Promise<Token | null> {
      const existing = this.getTokenByIdStore(id)
      if (existing) return existing

      const api = useTokenApi()
      try {
        const token = await api.getTokenById(id)
        if (token) {
          // immutably add
          this.tokens = { ...this.tokens, [token.symbol]: token }
          this.lastFetched = Date.now()
        }
        return token
      } catch (err: unknown) {
        // eslint-disable-next-line no-console
        console.error('[TokenStore] fetchTokenById failed:', err)
        throw err
      }
    },

    // ---- Internal utility: rebuild chainMap from tokenChains ----
    rebuildChainMap() {
      const map: Record<string, Chain> = {}
      for (const chains of Object.values(this.tokenChains)) {
        for (const ch of chains) {
          map[ch.name] = ch
        }
      }
      this.chainMap = map
    },
  },

  // options для плагина persist (оставляем имя и paths как было)
  // (в большинстве проектов persistence подключается через плагин Pinia; здесь указываем конфиг)
  persist: {
    key: 'token-store',
    paths: ['tokens', 'tokenChains', 'lastFetched'],
  },
})
