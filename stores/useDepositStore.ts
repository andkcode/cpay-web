// stores/useDepositStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch, reactive } from 'vue'
import type { Ref } from 'vue'
import { useRuntimeConfig } from '#app'
import { useAuthApi } from '@/composables/useAuthApi' // ваш обновлённый auth composable
import { useAuthStore } from '@/stores/useAuthStore'
import { useDepositApi } from '@/composables/useDepositApi'

/** --- Types --- */
export interface TokenInfo {
  symbol: string
  name?: string
  decimals?: number
  [k: string]: any
}

export interface ChainInfo {
  name: string
  chainId?: string | number
  explorer?: string
  [k: string]: any
}

export interface DepositWithQr {
  address: string
  qrDataUrl: string | null
}

/** --- Store --- */
export const useDepositStore = defineStore('deposit', () => {
  const config = useRuntimeConfig()
  const authStore = useAuthStore()
  const authApi = useAuthApi()
  const api = useDepositApi()

  // minimal reactive state
  const tokens = ref<TokenInfo[] | null>(null)
  const chainsMap = ref<Record<string, ChainInfo[]>>({}) // key: tokenSymbol -> chains
  const depositAddressMap = ref<Record<string, string>>({}) // key: chainName -> address
  const qrMap = ref<Record<string, string | null>>({}) // key: `${chainName}|${tokenSymbol}|${address}` -> dataUrl

  const loading = reactive({
    tokens: false,
    chains: {} as Record<string, boolean>,
    deposit: {} as Record<string, boolean>,
    qr: {} as Record<string, boolean>,
  })

  const error = reactive({
    tokens: null as string | null,
    chains: {} as Record<string, string | null>,
    deposit: {} as Record<string, string | null>,
    qr: {} as Record<string, string | null>,
  })

  // helpers: concurrent request deduplication (simple promise cache)
  const inflight = {
    tokens: null as Promise<TokenInfo[]> | null,
    chains: new Map<string, Promise<ChainInfo[]>>(),
    deposit: new Map<string, Promise<string>>(),
    qr: new Map<string, Promise<string | null>>(),
  }

  // computed
  const hasTokens = computed(() => Array.isArray(tokens.value) && tokens.value.length > 0)
  const isAuthenticated = computed(() => authStore.isAuthenticated)

  // internal shallow-equality update helpers to avoid unnecessary reactivity churn
  function setIfChanged<T>(refObj: Ref<T>, newValue: T) {
    try {
      const old = JSON.stringify(refObj.value)
      const neu = JSON.stringify(newValue)
      if (old !== neu) {
        // @ts-ignore
        refObj.value = newValue
      }
    } catch {
      // fallback if circular or large objects
      // @ts-ignore
      refObj.value = newValue
    }
  }

  // Clear caches on logout
  const clearAll = () => {
    tokens.value = null
    chainsMap.value = {}
    depositAddressMap.value = {}
    qrMap.value = {}
    // clear error/loading
    error.tokens = null
    error.chains = {}
    error.deposit = {}
    error.qr = {}
    loading.tokens = false
    loading.chains = {}
    loading.deposit = {}
    loading.qr = {}
    // clear inflight
    inflight.tokens = null
    inflight.chains.clear()
    inflight.deposit.clear()
    inflight.qr.clear()
  }

  // watch auth changes -> clear caches on logout
  watch(
    () => authStore.tokenRef,
    (newToken, oldToken) => {
      // if token removed -> clear and stop
      if (!newToken && oldToken) {
        clearAll()
      }
      // if token added (login) -> optionally prefetch tokens (light)
      if (newToken && !oldToken) {
        // don't await — best-effort prefetch
        fetchTokens().catch(() => {
          /* swallow: errors stored in error.tokens */
        })
      }
    }
  )

  /** Fetch tokens list (memoized). */
  async function fetchTokens(force = false): Promise<TokenInfo[]> {
    if (tokens.value && !force) return tokens.value
    if (inflight.tokens && !force) return inflight.tokens

    loading.tokens = true
    error.tokens = null

    const p = (async () => {
      try {
        const res = await api.getAllTokens()
        // expecting array
        const data = Array.isArray(res) ? res : (res?.data ?? [])
        setIfChanged(tokens, data)
        return data
      } catch (err: any) {
        error.tokens = err?.message ?? String(err)
        throw err
      } finally {
        loading.tokens = false
        inflight.tokens = null
      }
    })()

    inflight.tokens = p
    return p
  }

  /** Fetch chains for a token symbol (memoized). */
  async function fetchChainsForToken(symbol: string, force = false): Promise<ChainInfo[]> {
    if (!symbol) return []
    const key = symbol.toUpperCase()
    if (chainsMap.value[key] && !force) return chainsMap.value[key]
    if (inflight.chains.has(key) && !force) return inflight.chains.get(key)! as Promise<ChainInfo[]>

    loading.chains[key] = true
    error.chains[key] = null

    const p = (async () => {
      try {
        const res = await api.getChainsForToken(key)
        const data = Array.isArray(res) ? res : (res?.data ?? [])
        // only update if changed
        const copy = { ...chainsMap.value }
        copy[key] = data
        setIfChanged(chainsMap, copy)
        return data
      } catch (err: any) {
        error.chains[key] = err?.message ?? String(err)
        throw err
      } finally {
        loading.chains[key] = false
        inflight.chains.delete(key)
      }
    })()

    inflight.chains.set(key, p)
    return p
  }

  /** Get deposit address for chain (memoized). chainName assumed unique per user context. */
  async function fetchDepositAddress(chainName: string, force = false): Promise<string> {
    if (!chainName) throw new Error('chainName required')
    const key = chainName
    if (depositAddressMap.value[key] && !force) return depositAddressMap.value[key]
    if (inflight.deposit.has(key) && !force) return inflight.deposit.get(key)! as Promise<string>

    loading.deposit[key] = true
    error.deposit[key] = null

    const p = (async () => {
      try {
        const res = await api.getDepositAddress(chainName)
        // res may be { status:..., data:address } or bare string - handle both
        const address = typeof res === 'string' ? res : (res?.data ?? '')
        if (!address) throw new Error('Empty deposit address')
        const copy = { ...depositAddressMap.value, [key]: address }
        setIfChanged(depositAddressMap, copy)
        return address
      } catch (err: any) {
        error.deposit[key] = err?.message ?? String(err)
        throw err
      } finally {
        loading.deposit[key] = false
        inflight.deposit.delete(key)
      }
    })()

    inflight.deposit.set(key, p)
    return p
  }

  /** Get QR data URL for deposit (memoized). Builds unique cache key by chain+token+address. */
  async function fetchDepositQr(chainName: string, tokenSymbol: string, address: string, force = false): Promise<string | null> {
    if (!chainName || !tokenSymbol || !address) return null
    const key = `${chainName}|${tokenSymbol}|${address}`
    if (qrMap.value[key] && !force) return qrMap.value[key]
    if (inflight.qr.has(key) && !force) return inflight.qr.get(key)! as Promise<string | null>

    loading.qr[key] = true
    error.qr[key] = null

    const p = (async () => {
      try {
        const res = await api.getDepositQr(chainName, tokenSymbol, address)
        // res expected to be dataUrl or null
        const dataUrl = res ?? null
        const copy = { ...qrMap.value, [key]: dataUrl }
        setIfChanged(qrMap, copy)
        return dataUrl
      } catch (err: any) {
        error.qr[key] = err?.message ?? String(err)
        throw err
      } finally {
        loading.qr[key] = false
        inflight.qr.delete(key)
      }
    })()

    inflight.qr.set(key, p)
    return p
  }

  /** Convenience: get deposit + qr in one call. Will use cached address if present. */
  async function getDepositWithQr(chainName: string, tokenSymbol: string, force = false): Promise<DepositWithQr> {
    const address = await fetchDepositAddress(chainName, force)
    const qrDataUrl = await fetchDepositQr(chainName, tokenSymbol, address, force)
    return { address, qrDataUrl }
  }

  /** Force-clear caches (public) */
  function invalidateAll() {
    clearAll()
  }

  // Expose store API
  return {
    // state
    tokens,
    chainsMap,
    depositAddressMap,
    qrMap,
    loading,
    error,
    // computed
    hasTokens,
    isAuthenticated,
    // actions
    fetchTokens,
    fetchChainsForToken,
    fetchDepositAddress,
    fetchDepositQr,
    getDepositWithQr,
    invalidateAll,
  }
})
