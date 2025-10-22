// stores/useDepositStore.ts
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import { useDepositApi } from '@/composables/useDepositApi'
import { useAuthStore } from '@/stores/useAuthStore'

export interface DepositWithQr {
  address: string
  qrDataUrl: string | null
}

interface CachedValue<T> {
  value: T
  expiresAt: number
}

const DEPOSIT_CACHE_TTL = 5 * 60 * 1000 // 5 минут

export const useDepositStore = defineStore('deposit', {
  state: () => ({
    depositAddressMap: shallowRef<Record<string, CachedValue<string>>>({}),
    qrMap: shallowRef<Record<string, CachedValue<string | null>>>({}),
    isLoadingAddress: false,
    isLoadingQr: false,
    depositError: null as string | null,
    lastFetched: null as number | null,
  }),

  getters: {
    hasDeposits: (state): boolean => Object.keys(state.depositAddressMap).length > 0,
    hasDepositsError: (state): boolean => !!state.depositError,
    allDeposits: (state): string[] =>
      Object.values(state.depositAddressMap).map((c) => c.value),
    isLoadingDeposits: (state): boolean => state.isLoadingAddress || state.isLoadingQr,
  },

  actions: {
    isExpired(entry?: CachedValue<unknown>): boolean {
      return !entry || Date.now() > entry.expiresAt
    },

    getCachedAddress(chainSymbol: string): string | null {
      const cached = this.depositAddressMap[chainSymbol]
      if (!cached) return null
      return cached.value
    },

    getCachedQr(chainSymbol: string, tokenSymbol: string): string | null {
      const key = `${chainSymbol}|${tokenSymbol}`
      const cached = this.qrMap[key]
      if (!cached) return null
      return cached.value
    },

    /**
     * Fetch deposit address with stale-while-revalidate
     */
    async fetchDepositAddress(chainSymbol: string, options?: { force?: boolean }): Promise<string> {
      const force = options?.force ?? false
      if (!chainSymbol) throw new Error('Chain symbol is required')

      const cached = this.depositAddressMap[chainSymbol]
      const auth = useAuthStore()
      const api = useDepositApi()

      if (!auth.isAuthenticated) {
        const error = 'Not authenticated'
        this.depositError = error
        throw new Error(error)
      }

      // Stale-while-revalidate: если есть данные и не force → возвращаем сразу
      if (!force && cached) {
        if (!this.isExpired(cached)) {
          // данные свежие
          return cached.value
        }
        // данные устарели → отдаём stale, но обновляем в фоне
        this.revalidateDepositAddress(chainSymbol)
        return cached.value
      }

      // Полностью отсутствуют данные или force → fetch напрямую
      return await this.revalidateDepositAddress(chainSymbol)
    },

    /**
     * Background refresh / revalidate helper
     */
    async revalidateDepositAddress(chainSymbol: string): Promise<string> {
      const api = useDepositApi()
      try {
        this.isLoadingAddress = true
        const address = await api.getDepositAddress(chainSymbol)
        this.depositAddressMap = {
          ...this.depositAddressMap,
          [chainSymbol]: { value: address, expiresAt: Date.now() + DEPOSIT_CACHE_TTL },
        }
        this.lastFetched = Date.now()
        return address
      } catch (err: unknown) {
        console.error('[DepositStore] revalidateDepositAddress failed:', err)
        // не трогаем stale в случае ошибки
        return this.depositAddressMap[chainSymbol]?.value ?? ''
      } finally {
        this.isLoadingAddress = false
      }
    },

    /**
     * Fetch deposit QR with stale-while-revalidate
     */
    async fetchDepositQr(
      chainSymbol: string,
      tokenSymbol: string,
      address: string,
      options?: { force?: boolean }
    ): Promise<string | null> {
      const force = options?.force ?? false
      if (!chainSymbol || !tokenSymbol || !address) return null

      const key = `${chainSymbol}|${tokenSymbol}`
      const cached = this.qrMap[key]
      const auth = useAuthStore()
      const api = useDepositApi()

      if (!auth.isAuthenticated) {
        const error = 'Not authenticated'
        this.depositError = error
        throw new Error(error)
      }

      if (!force && cached) {
        if (!this.isExpired(cached)) {
          return cached.value
        }
        this.revalidateDepositQr(chainSymbol, tokenSymbol, address)
        return cached.value
      }

      return await this.revalidateDepositQr(chainSymbol, tokenSymbol, address)
    },

    async revalidateDepositQr(chainSymbol: string, tokenSymbol: string, address: string): Promise<string | null> {
      const api = useDepositApi()
      const key = `${chainSymbol}|${tokenSymbol}`
      try {
        this.isLoadingQr = true
        const qr = await api.getDepositQr(chainSymbol, tokenSymbol, address)
        this.qrMap = {
          ...this.qrMap,
          [key]: { value: qr, expiresAt: Date.now() + DEPOSIT_CACHE_TTL },
        }
        this.lastFetched = Date.now()
        return qr
      } catch (err: unknown) {
        console.error('[DepositStore] revalidateDepositQr failed:', err)
        return this.qrMap[key]?.value ?? null
      } finally {
        this.isLoadingQr = false
      }
    },

    async getDepositWithQr(
      chainSymbol: string,
      tokenSymbol: string,
      options?: { force?: boolean }
    ): Promise<DepositWithQr> {
      const address = await this.fetchDepositAddress(chainSymbol, options)
      const qrDataUrl = await this.fetchDepositQr(chainSymbol, tokenSymbol, address, options)
      return { address, qrDataUrl }
    },

    async refreshDeposits(): Promise<void> {
      const chains = Object.keys(this.depositAddressMap)
      await Promise.all(chains.map((chainSymbol) => this.fetchDepositAddress(chainSymbol, { force: true })))
    },

    clearDeposits(): void {
      this.depositAddressMap = {}
      this.qrMap = {}
      this.depositError = null
      this.lastFetched = null
      this.isLoadingAddress = false
      this.isLoadingQr = false
    },

    invalidateCache(): void {
      const now = Date.now()
      Object.keys(this.depositAddressMap).forEach((k) => {
        this.depositAddressMap[k].expiresAt = now - 1
      })
      Object.keys(this.qrMap).forEach((k) => {
        this.qrMap[k].expiresAt = now - 1
      })
      this.lastFetched = null
    },
  },
})
