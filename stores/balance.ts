// stores/wallet.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useRuntimeConfig } from '#app'
import { useAuthApi } from '~/composables/useAuthApi'

/**
 * Интерфейс ответа backend на запрос балансов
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
 * Pinia store для работы с wallet (балансами)
 * Хранит только безопасные данные (не хранит токены, приватные ключи или seed-фразы)
 */
export const useWalletStore = defineStore('wallet', () => {
  const config = useRuntimeConfig()
  const { issueSecureJwt, fetchWithJwt } = useAuthApi()

  /** State: массив балансов */
  const balances = ref<Balance[]>([])

  /** Getter: общий баланс пользователя */
  const totalBalance = computed(() =>
    balances.value.reduce((sum, b) => sum + (b.amount || 0), 0)
  )

  /**
   * Action: загрузка балансов с backend
   * Использует HttpOnly cookie и безопасную JWT-аутентификацию
   */
  const fetchBalances = async (): Promise<BalanceResponse> => {
    try {
      // ✅ Проверяем / обновляем JWT при необходимости
      await issueSecureJwt()

      // Запрос к API (через auth composable)
      const response = await fetchWithJwt<BalanceResponse>(`${config.public.apiBase}/api/v1/balance`)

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
