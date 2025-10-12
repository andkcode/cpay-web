// stores/useCheckStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useCheckApi } from '~/composables/useCheckApi'
import type { CheckResponse, CheckRequest } from '~/types/invoice'

/**
 * Pinia store для управления чеками:
 * - реактивное состояние (список, текущий чек, статус)
 * - взаимодействие с useCheckApi (авторизация через JWT)
 * - безопасное хранение в памяти (без cookie / localStorage)
 */
export const useCheckStore = defineStore('check', () => {
  const api = useCheckApi()

  /** Состояние */
  const checks = ref<CheckResponse[]>([])
  const currentCheck = ref<CheckResponse | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  /** Геттеры */
  const isLoaded = computed(() => checks.value.length > 0)
  const hasError = computed(() => !!error.value)
  const activeChecks = computed(() =>
    checks.value.filter((c) => c.status === 'ACTIVE')
  )

  /** Actions */

  /** Получить все чеки пользователя */
  async function fetchUserChecks() {
    loading.value = true
    error.value = null
    try {
      const data = await api.getUserChecks()
      checks.value = data
    } catch (err: any) {
      error.value = err?.message || 'Не удалось загрузить чеки'
      console.error('[CheckStore] fetchUserChecks error:', err)
    } finally {
      loading.value = false
    }
  }

  /** Получить чеки по статусу */
  async function fetchChecksByStatus(status: string) {
    loading.value = true
    error.value = null
    try {
      const data = await api.getChecksByStatus(status)
      checks.value = data
    } catch (err: any) {
      error.value = err?.message || 'Ошибка при фильтрации чеков'
      console.error('[CheckStore] fetchChecksByStatus error:', err)
    } finally {
      loading.value = false
    }
  }

  /** Создать новый чек */
  async function createCheck(payload: CheckRequest) {
    loading.value = true
    error.value = null
    try {
      const created = await api.createCheck(payload)
      checks.value.unshift(created)
      currentCheck.value = created
      return created
    } catch (err: any) {
      error.value = err?.message || 'Ошибка при создании чека'
      console.error('[CheckStore] createCheck error:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  /** Активировать чек */
  async function activateCheck(publicId: string) {
    loading.value = true
    error.value = null
    try {
      const updated = await api.activateCheck(publicId)
      updateCheck(updated)
      currentCheck.value = updated
      return updated
    } catch (err: any) {
      error.value = err?.message || 'Ошибка при активации чека'
      console.error('[CheckStore] activateCheck error:', err)
    } finally {
      loading.value = false
    }
  }

  /** Отменить чек */
  async function cancelCheck(publicId: string) {
    loading.value = true
    error.value = null
    try {
      const canceled = await api.cancelCheck(publicId)
      updateCheck(canceled)
      return canceled
    } catch (err: any) {
      error.value = err?.message || 'Ошибка при отмене чека'
      console.error('[CheckStore] cancelCheck error:', err)
    } finally {
      loading.value = false
    }
  }

  /** Получить чек по ID */
  async function fetchCheckById(publicId: string) {
    loading.value = true
    error.value = null
    try {
      const data = await api.getCheckById(publicId)
      currentCheck.value = data
      updateCheck(data)
      return data
    } catch (err: any) {
      error.value = err?.message || 'Ошибка при загрузке чека'
      console.error('[CheckStore] fetchCheckById error:', err)
    } finally {
      loading.value = false
    }
  }

  /** Вспомогательная функция: обновление состояния списка чеков */
  function updateCheck(updated: CheckResponse) {
    const idx = checks.value.findIndex((c) => c.publicId === updated.publicId)
    if (idx >= 0) checks.value[idx] = updated
    else checks.value.unshift(updated)
  }

  /** Очистить состояние (например, при logout) */
  function reset() {
    checks.value = []
    currentCheck.value = null
    loading.value = false
    error.value = null
  }

  return {
    // state
    checks,
    currentCheck,
    loading,
    error,

    // getters
    isLoaded,
    hasError,
    activeChecks,

    // actions
    fetchUserChecks,
    fetchChecksByStatus,
    fetchCheckById,
    createCheck,
    activateCheck,
    cancelCheck,
    reset,
  }
})
