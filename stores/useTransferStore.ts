// stores/useTransferStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useTransferApi } from '@/composables/useTransferApi'
import { useAuthStore } from '@/stores/useAuthStore'

export const useTransferStore = defineStore('transfer', () => {
  const auth = useAuthStore()
  const api = useTransferApi()

  // ===== STATE =====
  const transfers = ref<any[]>([])
  const isLoading = ref(false)
  const transferError = ref<string | null>(null)
  const lastFetched = ref<number | null>(null)

  // ===== COMPUTED =====
  const hasTransfers = computed(() => transfers.value.length > 0)
  const isCacheValid = computed(() =>
    lastFetched.value ? Date.now() - lastFetched.value < 1000 * 60 * 5 : false // 5 min TTL in memory only
  )
  const hasError = computed(() => !!transferError.value)
  const sortedTransfers = computed(() => {
    return [...transfers.value].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  })

  // ===== WATCHERS =====
  watch(
    () => auth.isAuthenticated,
    (loggedIn) => {
      if (!loggedIn) clearTransfers()
    }
  )

  // ===== ACTIONS =====
  async function fetchTransfers(options?: { force?: boolean }): Promise<void> {
    const force = options?.force ?? false
    if (!force && isCacheValid.value && hasTransfers.value) return

    if (!auth.isAuthenticated) {
      const error = 'Not authenticated'
      transferError.value = error
      throw new Error(error)
    }

    try {
      isLoading.value = true
      transferError.value = null
      const data = await api.getUserTransfers()
      transfers.value = data
      lastFetched.value = Date.now()
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch transfers'
      transferError.value = msg
      console.error('[TransferStore] fetchTransfers failed:', err)
    } finally {
      isLoading.value = false
    }
  }

  async function fetchTransferById(id: number): Promise<any | null> {
    if (!auth.isAuthenticated) {
      const error = 'Not authenticated'
      transferError.value = error
      throw new Error(error)
    }

    try {
      isLoading.value = true
      transferError.value = null
      const transfer = await api.getTransferById(id)
      const index = transfers.value.findIndex((t) => t.id === transfer.id)
      if (index !== -1) transfers.value[index] = transfer
      else transfers.value.unshift(transfer)
      return transfer
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch transfer'
      transferError.value = msg
      console.error('[TransferStore] fetchTransferById failed:', err)
      return null
    } finally {
      isLoading.value = false
    }
  }

  async function createTransfer(data: {
    receiverTelegramId: number
    tokenSymbol: string
    amount: number
  }): Promise<any | null> {
    if (!auth.isAuthenticated) {
      const error = 'Not authenticated'
      transferError.value = error
      throw new Error(error)
    }

    try {
      isLoading.value = true
      transferError.value = null
      const newTransfer = await api.createTransfer(data)
      transfers.value.unshift(newTransfer)
      return newTransfer
    } catch (err: any) {
      const msg = err?.message || 'Failed to create transfer'
      transferError.value = msg
      console.error('[TransferStore] createTransfer failed:', err)
      return null
    } finally {
      isLoading.value = false
    }
  }

  function clearTransfers() {
    transfers.value = []
    transferError.value = null
    lastFetched.value = null
    isLoading.value = false
  }

  function invalidateCache() {
    lastFetched.value = null
  }

  // ===== RETURN =====
  return {
    // state
    transfers,
    isLoading,
    transferError,
    lastFetched,

    // computed
    sortedTransfers,
    hasTransfers,
    hasError,
    isCacheValid,

    // actions
    fetchTransfers,
    fetchTransferById,
    createTransfer,
    clearTransfers,
    invalidateCache,
  }
})
