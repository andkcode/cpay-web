// composables/useBalanceApi.ts
import { ref } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'

/**
 * Сохранены все имена типов / интерфейсов
 */
export interface BalanceItem {
  available: number
  locked: number
  total: number
}

interface RawBalancesData {
  available?: Record<string, number>
  locked?: Record<string, number>
}

interface BalancesResponse {
  status: string
  message?: string | null
  data?: RawBalancesData
  available: Record<string, number>
  locked: Record<string, number>
  success?: boolean
}

/**
 * Утилиты локально в composable: ensureAuth + handleApiError
 * (Не меняют имён внешних API)
 */
function handleApiError(error: unknown, ctx = '[useBalanceApi]'): never {
  // Можно расширить: интеграция с Sentry / showError / createError
  // Строго типизированный выброс
  if (error instanceof Error) {
    console.error(`${ctx} error:`, error)
    throw new Error(error.message)
  }
  console.error(`${ctx} unknown error:`, error)
  throw new Error('Unknown API error')
}

export function useBalanceApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()
  // локальная индикация на случай, если composable используется напрямую
  const isFetching = ref(false)

  async function ensureAuth(): Promise<void> {
    if (!isAuthenticated.value) {
      // сохраняем оригинальное имя ошибки
      throw new Error('Not authenticated')
    }
  }

  /**
   * getBalances - запрашивает /balance и нормализует ответ в Record<symbol, BalanceItem>
   * Поведение и имя функции не изменено.
   */
  async function getBalances(): Promise<Record<string, BalanceItem>> {
    await ensureAuth()

    try {
      isFetching.value = true

      const response = await fetchWithJwt<BalancesResponse>('/balance', { method: 'GET' })

      // Сохраняем контракт проверки ответа как в оригинале
      if (response.status !== 'success' || !response.data) {
        throw new Error(response.message || 'Invalid balance response')
      }

      const { available = {}, locked = {} } = response.data

      const result: Record<string, BalanceItem> = {}
      const symbols = new Set([...Object.keys(available), ...Object.keys(locked)])
      symbols.forEach((symbol) => {
        const a = available[symbol] ?? 0
        const l = locked[symbol] ?? 0
        result[symbol] = {
          available: a,
          locked: l,
          total: a + l,
        }
      })

      return result
    } catch (err) {
      handleApiError(err)
    } finally {
      isFetching.value = false
    }
  }

  return { getBalances, isFetching }
}
