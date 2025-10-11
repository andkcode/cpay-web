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
  const { getToken, refreshTokenIfNeeded, issueSecureJwt } = useAuthApi()

  /** State: массив балансов */
  const balances = ref<Balance[]>([])

  /** Getter: общее количество всех активов */
  const totalBalance = computed(() => balances.value.reduce((sum, b) => sum + b.amount, 0))

  /**
   * Action: загрузка балансов с backend
   * Использует HttpOnly cookie / безопасный токен на серверной стороне
   */
  const fetchBalances = async (): Promise<BalanceResponse> => {
    try {
      // ✅ Обновляем токен, если нужно
      await refreshTokenIfNeeded()
      let token = getToken()

      // ⚠️ Безопасно: токен не хранится в localStorage, используется только для запроса
      if (!token) {
        const issued = await issueSecureJwt()
        token = issued.bearer
      }

      // SSR-совместимый вызов API
      const url = `${config.public.apiBase}/wallet/balance`
      const response = await $fetch<BalanceResponse>(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.success && response.data) {
        balances.value = response.data
      }

      return response
    } catch (err: any) {
      console.error('Failed to fetch wallet balances:', err.message || err)
      return { success: false, message: 'Failed to fetch balances' }
    }
  }

  return {
    balances,
    totalBalance,
    fetchBalances,
  }
})
