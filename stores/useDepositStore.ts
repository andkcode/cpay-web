// stores/useDepositStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import { useDepositApi } from '@/composables/useDepositApi'
import { useAuthStore } from '@/stores/useAuthStore'
import type { Token, Chain } from '@/stores/useTokenStore'

const CACHE_TTL = 1000 * 60 * 5 // 5 minutes
const STORAGE_KEY = 'deposits'

interface CachedDeposits {
  depositAddressMap: Record<string, string>
  qrMap: Record<string, string | null>
  lastFetched: number
}

export interface DepositWithQr {
  address: string
  qrDataUrl: string | null
}

export const useDepositStore = defineStore('deposit', () => {
  const auth = useAuthStore()
  const api = useDepositApi()

  // ─── State ──────────────────────────────────────────────
  const depositAddressMap = ref<Record<string, string>>({})
  const qrMap = ref<Record<string, string | null>>({})
  const isLoadingDeposits = ref(false)
  const depositError = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  // ─── Load from localStorage ─────────────────────────────
  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(STORAGE_KEY)
    if (cached) {
      try {
        const parsed: CachedDeposits = JSON.parse(cached)
        if (Date.now() - parsed.lastFetched < CACHE_TTL) {
          depositAddressMap.value = parsed.depositAddressMap
          qrMap.value = parsed.qrMap
          lastFetched.value = parsed.lastFetched
        }
      } catch (err) {
        console.warn('[DepositStore] Failed to parse localStorage cache:', err)
        localStorage.removeItem(STORAGE_KEY)
      }
    }
  }

  // ─── Watchers ───────────────────────────────────────────
  watch(
    [depositAddressMap, qrMap, lastFetched],
    ([addresses, qrs, time]) => {
      if (!time || typeof window === 'undefined') return
      const data: CachedDeposits = {
        depositAddressMap: addresses,
        qrMap: qrs,
        lastFetched: time,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    },
    { deep: true }
  )

  // Clear store on logout
  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) clearDeposits()
    }
  )

  // ─── Computed ───────────────────────────────────────────
  const hasDeposits = computed(() => Object.keys(depositAddressMap.value).length > 0)
  const isCacheValid = computed(() =>
    lastFetched.value ? Date.now() - lastFetched.value < CACHE_TTL : false
  )

  // ─── Helpers ────────────────────────────────────────────
  function getCachedAddress(chainName: string): string | null {
    return depositAddressMap.value[chainName] || null
  }

  function getCachedQr(chainName: string): string | null {
    return qrMap.value[chainName] || null
  }

  // ─── Actions ─────────────────────────────────────────────
  async function fetchDepositAddress(chainName: string, options?: { force?: boolean }): Promise<string> {
    const force = options?.force ?? false
    if (!chainName) throw new Error('Chain name is required')

    if (!force && isCacheValid.value && depositAddressMap.value[chainName]) {
      return depositAddressMap.value[chainName]
    }

    if (!auth.isAuthenticated) {
      const error = 'Not authenticated'
      depositError.value = error
      throw new Error(error)
    }

    try {
      isLoadingDeposits.value = true
      depositError.value = null

      const address = await api.getDepositAddress(chainName)
      depositAddressMap.value[chainName] = address
      lastFetched.value = Date.now()
      return address
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch deposit address'
      depositError.value = msg
      console.error('[DepositStore] fetchDepositAddress failed:', err)
      throw err
    } finally {
      isLoadingDeposits.value = false
    }
  }

  async function fetchDepositQr(
    chainName: string,
    tokenSymbol: string,
    address: string,
    options?: { force?: boolean }
  ): Promise<string | null> {
    const force = options?.force ?? false
    if (!chainName || !tokenSymbol || !address) return null

    const key = `${chainName}|${tokenSymbol}`
    if (!force && isCacheValid.value && qrMap.value[key]) {
      return qrMap.value[key]
    }

    if (!auth.isAuthenticated) {
      const error = 'Not authenticated'
      depositError.value = error
      throw new Error(error)
    }

    try {
      isLoadingDeposits.value = true
      depositError.value = null

      const qr = await api.getDepositQr(chainName, tokenSymbol, address)
      qrMap.value[key] = qr
      lastFetched.value = Date.now()
      return qr
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch deposit QR'
      depositError.value = msg
      console.error('[DepositStore] fetchDepositQr failed:', err)
      return null
    } finally {
      isLoadingDeposits.value = false
    }
  }

  async function getDepositWithQr(
    chainName: string,
    tokenSymbol: string,
    options?: { force?: boolean }
  ): Promise<DepositWithQr> {
    const address = await fetchDepositAddress(chainName, options)
    const qrDataUrl = await fetchDepositQr(chainName, tokenSymbol, address, options)
    return { address, qrDataUrl }
  }

  async function refreshDeposits(): Promise<void> {
    // Simple trigger to refetch all cached addresses
    const chains = Object.keys(depositAddressMap.value)
    await Promise.all(chains.map((chain) => fetchDepositAddress(chain, { force: true })))
  }

  // ─── Cache Control ───────────────────────────────────────
  function clearDeposits() {
    depositAddressMap.value = {}
    qrMap.value = {}
    depositError.value = null
    lastFetched.value = null
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  function invalidateCache() {
    lastFetched.value = null
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY)
  }

  // ─── Return ──────────────────────────────────────────────
  return {
    // state
    depositAddressMap,
    qrMap,
    isLoadingDeposits,
    depositError,
    lastFetched,

    // computed
    hasDeposits,
    isCacheValid,

    // helpers
    getCachedAddress,
    getCachedQr,

    // actions
    fetchDepositAddress,
    fetchDepositQr,
    getDepositWithQr,
    refreshDeposits,
    clearDeposits,
    invalidateCache,
  }
})
