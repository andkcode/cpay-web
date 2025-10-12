// stores/useBalanceStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useBalanceApi } from '@/composables/useBalanceApi'
import { useAuthStore } from '@/stores/useAuthStore'

export const useBalanceStore = defineStore('balance', () => {
  const auth = useAuthStore()
  const { fetchBalances } = useBalanceApi()

  /** --- State --- */
  const balance = ref<Record<string, number> | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const lastUpdated = ref<number | null>(null)

  /** --- Computed --- */
  const isLoaded = computed(() => !!balance.value && !loading.value && !error.value)
  const isEmpty = computed(() => !balance.value || Object.keys(balance.value).length === 0)

  /** --- Actions --- */
  async function loadBalances(force = false) {
    // skip if already loaded and not forced
    if (balance.value && !force) return balance.value

    if (!auth.isAuthenticated) {
      balance.value = null
      error.value = 'Not authenticated'
      return null
    }

    loading.value = true
    error.value = null

    try {
      const data = await fetchBalances()
      if (data?.success === false) {
        throw new Error(data?.message || 'Failed to load balance')
      }

      // only update if changed
      if (JSON.stringify(balance.value) !== JSON.stringify(data?.data)) {
        balance.value = data?.data || {}
        lastUpdated.value = Date.now()
      }
      return balance.value
    } catch (err: any) {
      console.warn('[BalanceStore] loadBalances error:', err)
      error.value = err?.message || 'Error loading balances'
      balance.value = null
      return null
    } finally {
      loading.value = false
    }
  }

  async function refresh() {
    return loadBalances(true)
  }

  function clear() {
    balance.value = null
    error.value = null
    lastUpdated.value = null
  }

  /** --- Reactions --- */
  // Автоматически очищаем баланс при логауте
  watch(
    () => auth.isAuthenticated,
    (isAuth) => {
      if (!isAuth) clear()
      else void loadBalances(true)
    },
    { immediate: true }
  )

  return {
    balance,
    loading,
    error,
    lastUpdated,
    isLoaded,
    isEmpty,
    loadBalances,
    refresh,
    clear,
  }
})
