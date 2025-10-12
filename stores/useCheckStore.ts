// stores/useCheckStore.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { CheckResponse } from '~/types/invoice'

/**
 * Pinia Store для управления состоянием чеков
 * - Реактивное кеширование данных
 * - Оптимизированные loading states
 * - Автоматическая синхронизация с auth
 */
export const useCheckStore = defineStore('checks', () => {
  // ============ STATE ============
  
  // Кеш чеков по publicId
  const checksCache = ref<Map<string, CheckResponse>>(new Map())
  
  // Список чеков пользователя
  const userChecks = ref<CheckResponse[]>([])
  
  // Чеки по статусам (опциональный кеш)
  const checksByStatus = ref<Map<string, CheckResponse[]>>(new Map())
  
  // Loading states (гранулярные)
  const loading = ref({
    userChecks: false,
    byId: new Set<string>(),
    byStatus: new Set<string>(),
    create: false,
    activate: new Set<string>(),
    cancel: new Set<string>(),
  })
  
  // Errors
  const errors = ref({
    userChecks: null as Error | null,
    byId: new Map<string, Error>(),
    byStatus: new Map<string, Error>(),
    create: null as Error | null,
    activate: new Map<string, Error>(),
    cancel: new Map<string, Error>(),
  })

  // ============ COMPUTED ============
  
  const hasUserChecks = computed(() => userChecks.value.length > 0)
  
  const isLoadingAny = computed(() => 
    loading.value.userChecks ||
    loading.value.create ||
    loading.value.byId.size > 0 ||
    loading.value.byStatus.size > 0 ||
    loading.value.activate.size > 0 ||
    loading.value.cancel.size > 0
  )
  
  // Получить чек из кеша
  const getCachedCheck = computed(() => (publicId: string) => {
    return checksCache.value.get(publicId) ?? null
  })

  // ============ ACTIONS ============
  
  /**
   * Добавить/обновить чек в кеше
   */
  function updateCheckCache(check: CheckResponse) {
    if (!check?.publicId) return
    checksCache.value.set(check.publicId, check)
    
    // Обновить в userChecks если есть
    const idx = userChecks.value.findIndex(c => c.publicId === check.publicId)
    if (idx !== -1) {
      userChecks.value[idx] = check
    }
  }
  
  /**
   * Обновить массив чеков
   */
  function setUserChecks(checks: CheckResponse[]) {
    userChecks.value = checks
    // Обновить кеш
    checks.forEach(check => {
      if (check.publicId) {
        checksCache.value.set(check.publicId, check)
      }
    })
  }
  
  /**
   * Установить чеки по статусу
   */
  function setChecksByStatus(status: string, checks: CheckResponse[]) {
    checksByStatus.value.set(status, checks)
    // Обновить кеш
    checks.forEach(check => {
      if (check.publicId) {
        checksCache.value.set(check.publicId, check)
      }
    })
  }
  
  /**
   * Удалить чек из всех кешей
   */
  function removeCheckFromCache(publicId: string) {
    checksCache.value.delete(publicId)
    userChecks.value = userChecks.value.filter(c => c.publicId !== publicId)
    
    // Удалить из всех статусов
    checksByStatus.value.forEach((checks, status) => {
      const filtered = checks.filter(c => c.publicId !== publicId)
      checksByStatus.value.set(status, filtered)
    })
  }
  
  /**
   * Очистить все данные (при logout)
   */
  function clearAll() {
    checksCache.value.clear()
    userChecks.value = []
    checksByStatus.value.clear()
    
    // Сбросить loading states
    loading.value = {
      userChecks: false,
      byId: new Set(),
      byStatus: new Set(),
      create: false,
      activate: new Set(),
      cancel: new Set(),
    }
    
    // Сбросить errors
    errors.value = {
      userChecks: null,
      byId: new Map(),
      byStatus: new Map(),
      create: null,
      activate: new Map(),
      cancel: new Map(),
    }
  }
  
  /**
   * Очистить ошибку
   */
  function clearError(type: keyof typeof errors.value, key?: string) {
    if (type === 'userChecks' || type === 'create') {
      errors.value[type] = null
    } else if (key) {
      const errorMap = errors.value[type] as Map<string, Error>
      errorMap.delete(key)
    }
  }

  // ============ HELPERS ============
  
  /**
   * Установить loading state
   */
  function setLoading(
    type: keyof typeof loading.value,
    value: boolean,
    key?: string
  ) {
    if (type === 'userChecks' || type === 'create') {
      loading.value[type] = value
    } else if (key) {
      const loadingSet = loading.value[type] as Set<string>
      if (value) {
        loadingSet.add(key)
      } else {
        loadingSet.delete(key)
      }
    }
  }
  
  /**
   * Установить ошибку
   */
  function setError(
    type: keyof typeof errors.value,
    error: Error | null,
    key?: string
  ) {
    if (type === 'userChecks' || type === 'create') {
      errors.value[type] = error
    } else if (key) {
      const errorMap = errors.value[type] as Map<string, Error>
      if (error) {
        errorMap.set(key, error)
      } else {
        errorMap.delete(key)
      }
    }
  }

  return {
    // State
    checksCache,
    userChecks,
    checksByStatus,
    loading,
    errors,
    
    // Computed
    hasUserChecks,
    isLoadingAny,
    getCachedCheck,
    
    // Actions
    updateCheckCache,
    setUserChecks,
    setChecksByStatus,
    removeCheckFromCache,
    clearAll,
    clearError,
    
    // Internal helpers (для composable)
    setLoading,
    setError,
  }
})