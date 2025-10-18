// stores/useDepositStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useDepositApi } from '@/composables/useDepositApi'
import { useAuthStore } from '@/stores/useAuthStore'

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
  const isLoadingAddress = ref(false)
  const isLoadingQr = ref(false)
  const depositError = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  // ─── Watch Auth ─────────────────────────────────────────
  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) clearDeposits()
    }
  )

  // ─── Computed ───────────────────────────────────────────
  const hasDeposits = computed(() => Object.keys(depositAddressMap.value).length > 0)
  const hasDepositsError = computed(() => !!depositError.value)
  const allDeposits = computed(() => Object.values(depositAddressMap.value))
  const isLoadingDeposits = computed(() => isLoadingAddress.value || isLoadingQr.value)

  // ─── Helpers ────────────────────────────────────────────
  function getCachedAddress(chainSymbol: string): string | null {
    return depositAddressMap.value[chainSymbol] || null
  }

  function getCachedQr(chainSymbol: string, tokenSymbol: string): string | null {
    const key = `${chainSymbol}|${tokenSymbol}`
    return qrMap.value[key] || null
  }

  // ─── Actions ─────────────────────────────────────────────
  async function fetchDepositAddress(chainSymbol: string, options?: { force?: boolean }): Promise<string> {
    const force = options?.force ?? false
    if (!chainSymbol) throw new Error('Chain symbol is required')

    if (!force && depositAddressMap.value[chainSymbol]) {
      return depositAddressMap.value[chainSymbol]
    }

    if (!auth.isAuthenticated) {
      const error = 'Not authenticated'
      depositError.value = error
      throw new Error(error)
    }

    try {
      isLoadingAddress.value = true
      depositError.value = null

      const address = await api.getDepositAddress(chainSymbol)
      depositAddressMap.value[chainSymbol] = address
      lastFetched.value = Date.now()
      return address
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch deposit address'
      depositError.value = msg
      console.error('[DepositStore] fetchDepositAddress failed:', err)
      throw err
    } finally {
      isLoadingAddress.value = false
    }
  }

  async function fetchDepositQr(
    chainSymbol: string,
    tokenSymbol: string,
    address: string,
    options?: { force?: boolean }
  ): Promise<string | null> {
    const force = options?.force ?? false
    if (!chainSymbol || !tokenSymbol || !address) return null

    const key = `${chainSymbol}|${tokenSymbol}`
    if (!force && qrMap.value[key]) {
      return qrMap.value[key]
    }

    if (!auth.isAuthenticated) {
      const error = 'Not authenticated'
      depositError.value = error
      throw new Error(error)
    }

    try {
      isLoadingQr.value = true
      depositError.value = null

      const qr = await api.getDepositQr(chainSymbol, tokenSymbol, address)
      qrMap.value[key] = qr
      lastFetched.value = Date.now()
      return qr
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch deposit QR'
      depositError.value = msg
      console.error('[DepositStore] fetchDepositQr failed:', err)
      return null
    } finally {
      isLoadingQr.value = false
    }
  }

  async function getDepositWithQr(
    chainSymbol: string,
    tokenSymbol: string,
    options?: { force?: boolean }
  ): Promise<DepositWithQr> {
    const address = await fetchDepositAddress(chainSymbol, options)
    const qrDataUrl = await fetchDepositQr(chainSymbol, tokenSymbol, address, options)
    return { address, qrDataUrl }
  }

  async function refreshDeposits(): Promise<void> {
    const chains = Object.keys(depositAddressMap.value)
    await Promise.all(chains.map((chainSymbol) => fetchDepositAddress(chainSymbol, { force: true })))
  }

  // ─── Cache Control ───────────────────────────────────────
  function clearDeposits() {
    depositAddressMap.value = {}
    qrMap.value = {}
    depositError.value = null
    lastFetched.value = null
    isLoadingAddress.value = false
    isLoadingQr.value = false
  }

  function invalidateCache() {
    lastFetched.value = null
  }

  // ─── Return ──────────────────────────────────────────────
  return {
    // state
    depositAddressMap,
    qrMap,
    isLoadingAddress,
    isLoadingQr,
    depositError,
    lastFetched,

    // computed
    hasDeposits,
    hasDepositsError,
    allDeposits,
    isLoadingDeposits,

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
