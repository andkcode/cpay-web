// stores/useWithdrawalStore.ts
import { defineStore } from 'pinia'
import { shallowRef, computed, watch } from 'vue'
import { useWithdrawalApi } from '@/composables/useWithdrawalApi'
import { useAuthStore } from '@/stores/useAuthStore'

export interface Withdrawal {
  id: number
  tokenSymbol: string
  chainName: string
  amount: string
  toAddress: string
  status: string
  createdAt: string
  txHash?: string
}

export const useWithdrawalStore = defineStore('withdrawal', () => {
  const auth = useAuthStore()
  const api = useWithdrawalApi()

  // ─── State (use shallowRef to avoid deep reactivity on arrays/objects) ──────────────────────────────
  const withdrawals = shallowRef<Withdrawal[]>([]) // preserves structure but avoids deep reactive overhead
  const isLoadingList = shallowRef(false)
  const isProcessing = shallowRef(false)
  const withdrawalError = shallowRef<string | null>(null)
  const lastFetched = shallowRef<number | null>(null)

  // ─── Computed ───────────────────────────────────────────
  const hasWithdrawals = computed(() => (withdrawals.value?.length ?? 0) > 0)
  const isBusy = computed(() => isLoadingList.value || isProcessing.value)
  const hasWithdrawalError = computed(() => !!withdrawalError.value)

  const completedWithdrawals = computed(() =>
    (withdrawals.value ?? []).filter((w) => w.status === 'completed')
  )

  const pendingWithdrawals = computed(() =>
    (withdrawals.value ?? []).filter((w) => w.status === 'pending')
  )

  // ─── Actions ─────────────────────────────────────────────

  /**
   * Fetch all user withdrawals
   * options.force bypasses in-flight guard and reloads data
   */
  async function fetchWithdrawals(options?: { force?: boolean }): Promise<Withdrawal[]> {
    if (!auth.isAuthenticated) {
      const error = 'Not authenticated'
      withdrawalError.value = error
      throw new Error(error)
    }

    // Prevent duplicate parallel list loads unless forced
    if (isLoadingList.value && !options?.force) return withdrawals.value

    try {
      isLoadingList.value = true
      withdrawalError.value = null

      const data = await api.getUserWithdrawals()
      // Normalize & map to internal Withdrawal shape if needed (keeps same shape here)
      withdrawals.value = Array.isArray(data) ? data : []
      lastFetched.value = Date.now()
      return withdrawals.value
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch withdrawals'
      withdrawalError.value = msg
      console.error('[WithdrawalStore] fetchWithdrawals failed:', err)
      // Return current list (possibly empty) to preserve non-throwing callers, as original behavior implied
      return withdrawals.value
    } finally {
      isLoadingList.value = false
    }
  }

  /**
   * Create a new withdrawal
   *
   * NOTE: original store signature uses amount: number (preserved).
   * The API expects amount: string — convert here explicitly to avoid type mismatch.
   */
  async function createWithdrawal(
    tokenSymbol: string,
    chainName: string,
    amount: number,
    toAddress: string
  ): Promise<Withdrawal | null> {
    if (!auth.isAuthenticated) {
      const error = 'Not authenticated'
      withdrawalError.value = error
      throw new Error(error)
    }

    try {
      isProcessing.value = true
      withdrawalError.value = null

      // convert numeric amount to string because API type is string
      const amountStr = String(amount)
      const newWithdrawal = await api.createWithdrawal(tokenSymbol, chainName, amountStr, toAddress)

      // Optimistic update — add to list immediately
      if (newWithdrawal) {
        // unshift on a shallowRef array
        withdrawals.value = [newWithdrawal, ...(withdrawals.value ?? [])]
      }

      return newWithdrawal
    } catch (err: any) {
      const msg = err?.message || 'Failed to create withdrawal'
      withdrawalError.value = msg
      console.error('[WithdrawalStore] createWithdrawal failed:', err)
      return null
    } finally {
      isProcessing.value = false
    }
  }

  /**
   * Refresh withdrawal by ID (re-fetch updated status)
   */
  async function refreshWithdrawalById(id: number): Promise<Withdrawal | null> {
    if (!auth.isAuthenticated) return null

    try {
      const updated = await api.getWithdrawalById(id)
      if (!updated) return null

      const existing = withdrawals.value ?? []
      const index = existing.findIndex((w) => w.id === id)
      if (index !== -1) {
        // immutable update to keep change detection predictable
        const next = existing.slice()
        next[index] = updated
        withdrawals.value = next
      } else {
        withdrawals.value = [updated, ...existing]
      }
      return updated
    } catch (err: any) {
      console.error(`[WithdrawalStore] refreshWithdrawalById(${id}) failed:`, err)
      return null
    }
  }

  /**
   * Clear all withdrawal data (on logout)
   */
  function clearWithdrawals() {
    withdrawals.value = []
    withdrawalError.value = null
    lastFetched.value = null
    isLoadingList.value = false
    isProcessing.value = false
  }

  // ─── Watch Authentication ───────────────────────────────
  // When user logs out, clear sensitive data
  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) clearWithdrawals()
    }
  )

  // ─── Return ──────────────────────────────────────────────
  return {
    // state
    withdrawals,
    isLoadingList,
    isProcessing,
    withdrawalError,
    lastFetched,

    // computed
    hasWithdrawals,
    isBusy,
    hasWithdrawalError,
    completedWithdrawals,
    pendingWithdrawals,

    // actions
    fetchWithdrawals,
    createWithdrawal,
    refreshWithdrawalById,
    clearWithdrawals,
  }
})
