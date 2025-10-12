// stores/wallet.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Ref } from 'vue'
import { useAuthStore } from './auth'
import { useRuntimeConfig } from '#app'

/**
 * --- Типы ---
 */
export interface Balance {
  asset: string
  amount: number
  available: number
  locked: number
}

export interface BalanceResponse {
  success: boolean
  message?: string
  data?: Balance[]
}

/**
 * --- Wallet Store ---
 * Хранит только безопасные данные (без токенов/seed)
 */
export const useWalletStore = defineStore('wallet', () => {
  const authStore = useAuthStore()
  const config = useRuntimeConfig()

  /** State: массив балансов */
  const balances: Ref<Balance[]> = ref([])

  /** Getter: общий баланс пользователя */
  const totalBalance = computed(() =>
    balances.value.reduce((sum, b) => sum + (b.amount || 0), 0)
  )

  /**
   * Загрузка балансов с backend
   * Автоматически проверяет/обновляет JWT через HttpOnly cookie
   */
  const fetchBalances = async (): Promise<BalanceResponse> => {
    try {
      // Проверяем и обновляем JWT при необходимости
      if (!authStore.isAuthenticated) {
        await authStore.issueSecureJwt()
        
      }

      // Запрос балансов через безопасный fetch
      const response = await authStore.fetchWithAuth<BalanceResponse>(`${config.public.apiBase}/balance`)

      if (response?.success && response.data) {
        balances.value = response.data
      }

      return response
    } catch (err: any) {
      console.error('❌ Failed to fetch wallet balances:', err.message || err)
      return { success: false, message: 'Failed to fetch balances' }
    }
  }

  return {
    balances,
    totalBalance,
    fetchBalances,
  }
})
