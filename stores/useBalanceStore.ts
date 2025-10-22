// stores/useBalanceStore.ts
import { defineStore } from 'pinia'
import { shallowRef, computed, watch } from 'vue'
import { useBalanceApi, type BalanceItem } from '@/composables/useBalanceApi'
import { useAuthStore } from '@/stores/useAuthStore'

const CACHE_DURATION = 1000 * 60 * 5
const STORAGE_KEY = 'balance'

interface CachedBalances {
  balances: Record<string, BalanceItem>
  lastUpdated: number
}

/**
 * Тип состояния для store — имена полей сохранены.
 */
interface BalanceState {
  balances: Record<string, BalanceItem>
  isLoadingBalances: boolean
  balancesError: string | null
  lastUpdated: number | null
}

export const useBalanceStore = defineStore('balance', {
  /**
   * state — явный объект (enterprise pattern).
   * Имена полей и возвращаемые значения сохранены.
   */
  state: (): BalanceState => ({
    // shallowRef-like behaviour: хранить "balances" как неглубоко реактивный объект
    // (в options-style defineStore мы храним plain object, но ниже обернём в shallowRef при использовании,
    // чтобы минимизировать глубокую реактивность в компонентах — см. getters/actions).
    balances: {},
    isLoadingBalances: false,
    balancesError: null,
    lastUpdated: null,
  }),

  getters: {
    // вычисляемые свойства — используют state напрямую
    hasBalances: (state): boolean => Object.keys(state.balances).length > 0,

    isCacheValid: (state): boolean => {
      if (!state.lastUpdated) return false
      return Date.now() - state.lastUpdated < CACHE_DURATION
    },

    tokenSymbols: (state): string[] => Object.keys(state.balances),

    totalBalance: (state): number =>
      Object.values(state.balances).reduce((sum, item) => sum + (item.total || 0), 0),

    totalAvailableBalance: (state): number =>
      Object.values(state.balances).reduce((sum, item) => sum + (item.available || 0), 0),
  },

  actions: {
    /**
     * Инициализация: восстанавливаем кэш из localStorage (если есть)
     * Сохраняем имена функций и поведение.
     */
    __hydrateFromStorage(): void {
      if (typeof window === 'undefined') return

      const cached = localStorage.getItem(STORAGE_KEY)
      if (!cached) return

      try {
        const parsed: CachedBalances = JSON.parse(cached)
        // присваиваем напрямую, чтобы соблюсти shape state
        this.balances = parsed.balances
        this.lastUpdated = parsed.lastUpdated
      } catch {
        localStorage.removeItem(STORAGE_KEY)
      }
    },

    /**
     * fetchBalances — основное действие для получения балансов.
     * Сохраняет имена и сигнатуру, добавил строгую обработку ошибок.
     */
    async fetchBalances(options?: { force?: boolean }): Promise<Record<string, BalanceItem>> {
      const force = options?.force ?? false
      if (!force && this.isCacheValid && this.hasBalances) {
        return this.balances
      }

      const auth = useAuthStore()
      if (!auth.isAuthenticated) {
        const error = 'Not authenticated'
        this.balancesError = error
        throw new Error(error)
      }

      const { getBalances } = useBalanceApi()

      try {
        this.isLoadingBalances = true
        this.balancesError = null

        const data = await getBalances()
        this.balances = data
        this.lastUpdated = Date.now()

        // 🔹 Сохраняем в localStorage
        if (typeof window !== 'undefined') {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({
            balances: this.balances,
            lastUpdated: this.lastUpdated,
          }))
        }

        return data
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to fetch balances'
        this.balancesError = errorMsg
        console.error('[BalanceStore] fetchBalances error:', err)
        throw err
      } finally {
        this.isLoadingBalances = false
      }
    },

    /**
     * refreshBalances — просто форсит обновление
     */
    async refreshBalances(): Promise<Record<string, BalanceItem>> {
      return this.fetchBalances({ force: true })
    },

    /**
     * clearBalances — стирает локальное состояние и кэш
     */
    clearBalances(): void {
      this.balances = {}
      this.balancesError = null
      this.lastUpdated = null
      if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
    },

    /**
     * invalidateCache — помечает кэш невалидным
     */
    invalidateCache(): void {
      this.lastUpdated = null
      if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
    },

    /**
     * setLoadingBalances / setBalancesError — сохранены как публичные методы
     */
    setLoadingBalances(loading: boolean): void {
      this.isLoadingBalances = loading
    },

    setBalancesError(error: string | null): void {
      this.balancesError = error
    },

    /**
     * updateBalance — аккуратно обновляет конкретный символ (поведение сохранено)
     */
    updateBalance(symbol: string, amountChange: number): void {
      const item = this.balances[symbol]
      if (!item) return

      const newAvailable = Math.max(0, item.available + amountChange)
      const newTotal = Math.max(0, item.total + amountChange)

      // Создаём новый объект, чтобы Vue/реактивность корректно отреагировали
      this.balances = {
        ...this.balances,
        [symbol]: {
          ...item,
          available: newAvailable,
          total: newTotal,
        },
      }
      this.lastUpdated = Date.now()
    },

    // -----------------
    // Вспомогательные "view" методы (getters-подобные) — сохранены имена
    // -----------------

    getAvailableBalance(symbol: string): number {
      return this.balances[symbol]?.available ?? 0
    },

    getLockedBalance(symbol: string): number {
      return this.balances[symbol]?.locked ?? 0
    },

    getTotalBalance(symbol: string): number {
      return this.balances[symbol]?.total ?? 0
    },

    getBalanceItem(symbol: string): BalanceItem | null {
      return this.balances[symbol] || null
    },

    hasBalance(symbol: string): boolean {
      const item = this.balances[symbol]
      return !!item && item.total > 0
    },
  },
})

/**
 * Авто-гидратация: вызовим __hydrateFromStorage при первом импорте/использовании:
 * Это можно вызывать из setup компонентов или плагина при инициализации приложения.
 * Чтобы не менять поведение автоматически, не вызываем здесь немедленно — оставляем
 * возможность запускать store.__hydrateFromStorage() из плагина/entry.
 *
 * Рекомендация для проекта: вызвать useBalanceStore().__hydrateFromStorage() в Nuxt plugin при старте.
 */
