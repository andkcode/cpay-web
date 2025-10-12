// stores/useHistoryStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch, reactive } from 'vue'
import type { Ref } from 'vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useHistoryApi } from '@/composables/useHistoryApi'

/**
 * Store: useHistoryStore
 * - thin, production-ready business logic for fetching balances / deposits / withdrawals
 * - minimal state: data arrays, loading flags, error
 * - memoized requests with TTL
 * - reacts to auth changes (hot-update on login/logout)
 */

export interface Balance {
  asset: string
  amount: number
  available: number
  locked: number
}

export interface DepositItem {
  id: number
  amount: number
  token: string
  chainName: string
  status: string
  createdAt: string
  depositAddress?: string
  destinationAddress?: string
}

type CacheEntry<T> = {
  data: T
  ts: number
}

const DEFAULT_TTL = 30_000 // 30s cache

export const useHistoryStore = defineStore('history', () => {
  const auth = useAuthStore()
  const api = useHistoryApi()

  // reactive state
  const balances = ref<Balance[] | null>(null)
  const deposits = ref<DepositItem[] | null>(null)
  const withdrawals = ref<DepositItem[] | null>(null)

  const loading = reactive({
    balances: false,
    deposits: false,
    withdrawals: false,
  })

  const error = reactive({
    balances: null as string | null,
    deposits: null as string | null,
    withdrawals: null as string | null,
  })

  // internal caches and inflight trackers
  const cache = {
    balances: new Map<string, CacheEntry<Balance[]>>(),
    deposits: new Map<string, CacheEntry<DepositItem[]>>(),
    withdrawals: new Map<string, CacheEntry<DepositItem[]>>(),
  }

  const inflight = {
    balances: new Map<string, Promise<Balance[]>>(),
    deposits: new Map<string, Promise<DepositItem[]>>(),
    withdrawals: new Map<string, Promise<DepositItem[]>>(),
  }

  // helpers
  const isCacheValid = (entry: CacheEntry<any> | undefined, ttl = DEFAULT_TTL) => {
    if (!entry) return false
    return Date.now() - entry.ts < ttl
  }

  const cacheKey = (params: Record<string, any> | undefined) => (params ? JSON.stringify(params) : '__default')

  // PUBLIC: fetch balances (memoized)
  async function fetchBalances(force = false): Promise<Balance[]> {
    const key = cacheKey(undefined)
    const cached = cache.balances.get(key)
    if (!force && isCacheValid(cached)) return cached!.data

    const existing = inflight.balances.get(key)
    if (existing) return existing

    const p = (async () => {
      loading.balances = true
      error.balances = null
      try {
        const res = await api.getBalances()
        cache.balances.set(key, { data: res, ts: Date.now() })
        balances.value = res
        return res
      } catch (e: any) {
        error.balances = (e && e.message) || String(e)
        throw e
      } finally {
        loading.balances = false
        inflight.balances.delete(key)
      }
    })()

    inflight.balances.set(key, p)
    return p
  }

  // PUBLIC: fetch deposits with optional params (status, token)
  async function fetchDeposits(params?: { status?: string; token?: string }, force = false) {
    const key = cacheKey(params)
    const cached = cache.deposits.get(key)
    if (!force && isCacheValid(cached)) return cached!.data

    const existing = inflight.deposits.get(key)
    if (existing) return existing

    const p = (async () => {
      loading.deposits = true
      error.deposits = null
      try {
        const res = await api.getUserDeposits(params?.status, params?.token)
        cache.deposits.set(key, { data: res, ts: Date.now() })
        // If default params, keep top-level deposits for convenience
        if (!params) deposits.value = res
        return res
      } catch (e: any) {
        error.deposits = (e && e.message) || String(e)
        throw e
      } finally {
        loading.deposits = false
        inflight.deposits.delete(key)
      }
    })()

    inflight.deposits.set(key, p)
    return p
  }

  async function fetchWithdrawals(params?: { status?: string; token?: string }, force = false) {
    const key = cacheKey(params)
    const cached = cache.withdrawals.get(key)
    if (!force && isCacheValid(cached)) return cached!.data

    const existing = inflight.withdrawals.get(key)
    if (existing) return existing

    const p = (async () => {
      loading.withdrawals = true
      error.withdrawals = null
      try {
        const res = await api.getUserWithdrawals(params?.status, params?.token)
        cache.withdrawals.set(key, { data: res, ts: Date.now() })
        if (!params) withdrawals.value = res
        return res
      } catch (e: any) {
        error.withdrawals = (e && e.message) || String(e)
        throw e
      } finally {
        loading.withdrawals = false
        inflight.withdrawals.delete(key)
      }
    })()

    inflight.withdrawals.set(key, p)
    return p
  }

  // single-item fetchers (no caching beyond short-term)
  async function fetchDepositById(id: number) {
    return api.getDepositById(id)
  }

  async function fetchWithdrawalById(id: number) {
    return api.getWithdrawalById(id)
  }

  // Clears cached data and state
  function clearAll() {
    cache.balances.clear()
    cache.deposits.clear()
    cache.withdrawals.clear()
    balances.value = null
    deposits.value = null
    withdrawals.value = null
    error.balances = null
    error.deposits = null
    error.withdrawals = null
  }

  // React to auth changes: hot update on login / logout
  // tokenRef is reactive ref exposed by auth store
  if (typeof window !== 'undefined') {
    watch(
      () => auth.tokenRef,
      (newRef) => {
        // if token removed -> clear all
        if (!newRef || !newRef.value) {
          clearAll()
          return
        }
        // token appeared -> proactively refresh minimal data (balances)
        // don't await to avoid blocking
        void fetchBalances(true).catch(() => {
          // swallow - error is exposed in state
        })
      },
      { immediate: false }
    )
  }

  const hasBalances = computed(() => !!balances.value && balances.value.length > 0)

  return {
    // state
    balances,
    deposits,
    withdrawals,
    loading,
    error,
    // getters
    hasBalances,
    // actions
    fetchBalances,
    fetchDeposits,
    fetchWithdrawals,
    fetchDepositById,
    fetchWithdrawalById,
    clearAll,
  }
})
