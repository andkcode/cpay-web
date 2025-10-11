// stores/deposit.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Ref } from 'vue'
import { useRuntimeConfig } from '#app'

// Используем твой composable для deposit (он внутри использует useAuthApi)
// Как ты просил — auth логика остаётся в useAuthApi и вызывается внутри useFullDepositApi.
import { useFullDepositApi } from '~/composables/useFullDepositApi'

// -----------------------------
// Типы и интерфейсы (экспортируемые)
// -----------------------------

/**
 * Metadata for a token available for deposit
 */
export interface TokenMeta {
  symbol: string
  name?: string
  decimals?: number
  logoUrl?: string | null
}

/**
 * Chain information where token can be deposited
 */
export interface ChainInfo {
  chainName: string
  chainId?: number | string
  explorerUrl?: string | null
}

/**
 * Response from backend when requesting a deposit address
 */
export interface DepositAddressResponse {
  status: 'success' | 'error'
  data?: string // deposit address when success
  message?: string
}

/**
 * Combined response when asking deposit + QR
 */
export interface DepositWithQr {
  status: 'success' | 'error'
  data?: {
    address: string
    qrDataUrl?: string | null
  }
  message?: string
}

/**
 * Generic API error wrapper used in store state
 */
export interface ApiError {
  code?: number | string
  message: string
  raw?: unknown
}

// -----------------------------
// Pinia store: deposit
// -----------------------------

/**
 * Deposit store
 *
 * Responsibilities:
 * - cache token list & chain list (read-only metadata)
 * - fetch deposit address and QR
 * - keep loading / error state
 *
 * SECURITY NOTES (important):
 * - Never store private keys, seed-phrases, or access tokens here.
 * - Do NOT persist sensitive data to localStorage/sessionStorage.
 * - Backend must set HttpOnly cookie for auth (store assumes backend handles token storage).
 * - XSS risks: avoid injecting any HTML coming from server into DOM. If server returns user-provided strings,
 *   sanitize before rendering.
 */
export const useDepositStore = defineStore('deposit', () => {
  // runtime config (API base) — optional; store should not rely on client-only globals
  const config = useRuntimeConfig?.() // may be undefined during tests; guard usage

  // internal API wrapper from provided composable
  const depositApi = useFullDepositApi()

  // --- State ---
  const tokens: Ref<TokenMeta[] | null> = ref(null)
  const chainsByToken: Ref<Record<string, ChainInfo[]> | null> = ref(null)
  const lastFetchedAt: Ref<Date | null> = ref(null)

  // single deposit result (address + qr)
  const depositAddress: Ref<string | null> = ref(null)
  const depositQrDataUrl: Ref<string | null> = ref(null)

  // UI state
  const isLoading: Ref<boolean> = ref(false)
  const error: Ref<ApiError | null> = ref(null)

  // --- Derived state (getters) ---
  const hasTokens = computed(() => Array.isArray(tokens.value) && tokens.value.length > 0)
  const isIdle = computed(() => !isLoading.value && error.value === null)

  // --- Helpers ---
  function clearError() {
    error.value = null
  }

  function setError(e: unknown) {
    // Normalize error to ApiError
    if (e && typeof e === 'object' && 'message' in (e as any)) {
      error.value = { message: (e as any).message, raw: e }
    } else if (typeof e === 'string') {
      error.value = { message: e }
    } else {
      error.value = { message: 'Unknown error', raw: e }
    }
  }

  // --- Actions ---
  /**
   * Load all supported tokens for deposit from backend and cache them in state.
   * Safe to call on SSR or client — $fetch should be used inside composable.
   */
  async function loadTokens(force = false): Promise<TokenMeta[]> {
    if (tokens.value && !force) return tokens.value

    clearError()
    isLoading.value = true
    try {
      // useFullDepositApi.getAllTokens handles auth (calls useAuthApi internally)
      const resp = await depositApi.getAllTokens()
      // Expected server shape: array of tokens. We'll be defensive in parsing.
      if (!resp) throw new Error('Empty response from tokens API')

      // If backend uses wrapper { status, data } normalize accordingly:
      const data: any = resp?.data ?? resp
      if (!Array.isArray(data)) {
        // try common wrapper
        if (resp?.status === 'error') throw new Error(resp?.message || 'Failed to fetch tokens')
        throw new Error('Unexpected tokens payload')
      }

      // Map to TokenMeta and cache
      tokens.value = data.map((t: any) => ({
        symbol: String(t.symbol),
        name: t.name ?? t.symbol,
        decimals: typeof t.decimals === 'number' ? t.decimals : undefined,
        logoUrl: t.logoUrl ?? t.logo ?? null,
      } as TokenMeta))

      lastFetchedAt.value = new Date()
      return tokens.value
    } catch (err) {
      setError(err)
      // Re-throw so callers can handle if they want
      throw err
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Load chains for a given token symbol and cache them.
   */
  async function loadChainsForToken(symbol: string, force = false): Promise<ChainInfo[]> {
    if (!symbol) throw new Error('Symbol is required')
    clearError()
    isLoading.value = true
    try {
      // If cached and not forcing, return
      if (chainsByToken.value?.[symbol] && !force) {
        return chainsByToken.value[symbol]
      }

      const resp = await depositApi.getChainsForToken(symbol)
      if (!resp) throw new Error('Empty response from chains API')
      const data: any = resp?.data ?? resp
      if (!Array.isArray(data)) {
        if (resp?.status === 'error') throw new Error(resp?.message || 'Failed to fetch chains')
        throw new Error('Unexpected chains payload')
      }

      const mapped: ChainInfo[] = data.map((c: any) => ({
        chainName: String(c.chainName ?? c.name),
        chainId: c.chainId,
        explorerUrl: c.explorerUrl ?? null,
      }))

      // initialize if null
      if (!chainsByToken.value) chainsByToken.value = {}
      chainsByToken.value[symbol] = mapped
      lastFetchedAt.value = new Date()
      return mapped
    } catch (err) {
      setError(err)
      throw err
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Get deposit address for chain and optionally token; also fetch QR.
   * This is the primary flow used in UI.
   *
   * Returns typed DepositWithQr. Keeps latest address/qr in store.
   */
  async function fetchDepositWithQr(chainName: string, tokenSymbol: string): Promise<DepositWithQr> {
    if (!chainName) throw new Error('chainName required')
    if (!tokenSymbol) throw new Error('tokenSymbol required')

    clearError()
    isLoading.value = true
    depositAddress.value = null
    depositQrDataUrl.value = null

    try {
      // First request deposit address
      const depositResp: any = await depositApi.getDepositAddress(chainName)
      // depositResp may be { status, data } or direct value
      if (!depositResp) {
        throw new Error('Empty deposit response')
      }

      // Normalize
      const depositStatus = depositResp.status ?? (depositResp.data ? 'success' : 'error')
      const address = depositResp.data ?? depositResp

      if (depositStatus === 'error' || !address) {
        const msg = depositResp?.message ?? 'Failed to obtain deposit address'
        throw new Error(msg)
      }

      depositAddress.value = String(address)

      // Second: fetch QR image
      // Some backends return base64 blob wrapper, some direct data URL. Be defensive.
      const qrResp: any = await depositApi.getDepositQr(chainName, tokenSymbol, depositAddress.value)

      let qrDataUrl: string | null = null
      if (!qrResp) {
        // no qr available but address ok
        qrDataUrl = null
      } else if (typeof qrResp === 'string') {
        // maybe already data URL or base64
        qrDataUrl = qrResp.startsWith('data:') ? qrResp : `data:image/png;base64,${qrResp}`
      } else if (qrResp?.data) {
        qrDataUrl = `data:image/png;base64,${qrResp.data}`
      } else {
        // attempt to coerce
        try {
          qrDataUrl = JSON.stringify(qrResp)
        } catch {
          qrDataUrl = null
        }
      }

      depositQrDataUrl.value = qrDataUrl

      lastFetchedAt.value = new Date()

      return {
        status: 'success',
        data: {
          address: depositAddress.value,
          qrDataUrl,
        },
      }
    } catch (err) {
      setError(err)
      return {
        status: 'error',
        message: error.value?.message ?? 'Unknown error',
      }
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Clear cached deposit address / qr (for safety when user logs out, etc.)
   * IMPORTANT: call this on logout to avoid leaking data between sessions.
   */
  function clearSensitiveCache() {
    depositAddress.value = null
    depositQrDataUrl.value = null
    // do not clear tokens/chains (metadata) unless explicitly needed
  }

  // Expose store shape
  return {
    // state
    tokens,
    chainsByToken,
    depositAddress,
    depositQrDataUrl,
    lastFetchedAt,
    isLoading,
    error,

    // getters
    hasTokens,
    isIdle,

    // actions
    loadTokens,
    loadChainsForToken,
    fetchDepositWithQr,
    clearSensitiveCache,
    clearError,
  }
})
