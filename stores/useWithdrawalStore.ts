// stores/useWithdrawalStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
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

  // ─── State ──────────────────────────────────────────────
  const withdrawals = ref<Withdrawal[]>([])
  const isLoadingList = ref(false)
  const isProcessing = ref(false)
  const withdrawalError = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  // ─── Computed ───────────────────────────────────────────
  const hasWithdrawals = computed(() => withdrawals.value.length > 0)
  const isBusy = computed(() => isLoadingList.value || isProcessing.value)
  const hasWithdrawalError = computed(() => !!withdrawalError.value)

  const completedWithdrawals = computed(() =>
    withdrawals.value.filter(w => w.status === 'completed')
  )

  const pendingWithdrawals = computed(() =>
    withdrawals.value.filter(w => w.status === 'pending')
  )

  // ─── Actions ─────────────────────────────────────────────

  /**
   * Fetch all user withdrawals
   */
  async function fetchWithdrawals(options?: { force?: boolean }): Promise<Withdrawal[]> {
    if (!auth.isAuthenticated) {
      const error = 'Not authenticated'
      withdrawalError.value = error
      throw new Error(error)
    }

    if (isLoadingList.value && !options?.force) return withdrawals.value

    try {
      isLoadingList.value = true
      withdrawalError.value = null

      const data = await api.getUserWithdrawals()
      withdrawals.value = Array.isArray(data) ? data : []
      lastFetched.value = Date.now()
      return withdrawals.value
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch withdrawals'
      withdrawalError.value = msg
      console.error('[WithdrawalStore] fetchWithdrawals failed:', err)
      return []
    } finally {
      isLoadingList.value = false
    }
  }

  /**
   * Create a new withdrawal
   */
  async function createWithdrawal(
    tokenSymbol: string,
    chainName: string,
    amount: string,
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

      const newWithdrawal = await api.createWithdrawal(tokenSymbol, chainName, amount, toAddress)
      // Optimistic update — add to list immediately
      withdrawals.value.unshift(newWithdrawal)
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
      const index = withdrawals.value.findIndex(w => w.id === id)
      if (index !== -1) {
        withdrawals.value[index] = updated
      } else {
        withdrawals.value.unshift(updated)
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
