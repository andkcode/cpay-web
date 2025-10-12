// stores/useCheckStore.ts
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { CheckResponse } from '~/types/invoice'

/**
 * Pinia Store для управления чеками
 * 
 * Архитектура:
 * - Composition API setup syntax (оптимальная реактивность)
 * - Разделение loading/error states по операциям
 * - Intelligent кеширование с TTL
 * - Computed для автоматической мемоизации
 * - Type-safe error handling
 */

// Типы для loading/error states
type LoadingOperations = {
  create: boolean
  userChecks: boolean
  byId: Map<string, boolean>
  byStatus: Map<string, boolean>
  activate: Map<string, boolean>
  cancel: Map<string, boolean>
}

type ErrorOperations = {
  create: Error | null
  userChecks: Error | null
  byId: Map<string, Error>
  byStatus: Map<string, Error>
  activate: Map<string, Error>
  cancel: Map<string, Error>
}

// Интерфейс кеша с TTL
interface CacheEntry {
  data: CheckResponse
  timestamp: number
}

export const useCheckStore = defineStore('check', () => {
  // ==================== State ====================
  
  // Основной кеш чеков (по publicId)
  const checksCache = ref(new Map<string, CacheEntry>())
  
  // Кеш по статусу
  const checksByStatusCache = ref(new Map<string, CheckResponse[]>())
  
  // Все чеки пользователя
  const userChecksData = ref<CheckResponse[]>([])
  
  // Loading states (детализированные)
  const loading = ref<LoadingOperations>({
    create: false,
    userChecks: false,
    byId: new Map(),
    byStatus: new Map(),
    activate: new Map(),
    cancel: new Map(),
  })
  
  // Error states (детализированные)
  const errors = ref<ErrorOperations>({
    create: null,
    userChecks: null,
    byId: new Map(),
    byStatus: new Map(),
    activate: new Map(),
    cancel: new Map(),
  })
  
  // Конфигурация кеширования
  const CACHE_TTL = 5 * 60 * 1000 // 5 минут

  // ==================== Computed (Мемоизация) ====================
  
  /**
   * Все чеки пользователя (sorted by createdAt desc)
   */
  const userChecks = computed(() => {
    return [...userChecksData.value].sort((a, b) => {
      const dateA = new Date(a.createdAt || 0).getTime()
      const dateB = new Date(b.createdAt || 0).getTime()
      return dateB - dateA
    })
  })
  
  /**
   * Флаг наличия пользовательских чеков
   */
  const hasUserChecks = computed(() => userChecksData.value.length > 0)
  
  /**
   * Активные чеки (ACTIVE)
   */
  const activeChecks = computed(() => {
    return userChecks.value.filter(check => check.status === 'ACTIVE')
  })
  
  /**
   * Ожидающие чеки (PENDING)
   */
  const pendingChecks = computed(() => {
    return userChecks.value.filter(check => check.status === 'PENDING')
  })
  
  /**
   * Завершённые чеки (COMPLETED, CANCELLED)
   */
  const completedChecks = computed(() => {
    return userChecks.value.filter(check => 
      check.status === 'COMPLETED' || check.status === 'CANCELLED'
    )
  })
  
  /**
   * Группировка чеков по статусу
   */
  const checksByStatus = computed(() => {
    const grouped = new Map<string, CheckResponse[]>()
    
    for (const check of userChecks.value) {
      const status = check.status
      if (!grouped.has(status)) {
        grouped.set(status, [])
      }
      grouped.get(status)!.push(check)
    }
    
    return grouped
  })
  
  /**
   * Есть ли активные loading операции
   */
  const hasAnyLoading = computed(() => {
    return loading.value.create ||
           loading.value.userChecks ||
           loading.value.byId.size > 0 ||
           loading.value.byStatus.size > 0 ||
           loading.value.activate.size > 0 ||
           loading.value.cancel.size > 0
  })
  
  /**
   * Есть ли ошибки
   */
  const hasAnyError = computed(() => {
    return !!errors.value.create ||
           !!errors.value.userChecks ||
           errors.value.byId.size > 0 ||
           errors.value.byStatus.size > 0 ||
           errors.value.activate.size > 0 ||
           errors.value.cancel.size > 0
  })

  // ==================== Cache Management ====================
  
  /**
   * Проверка валидности кеша по TTL
   */
  const isCacheValid = (timestamp: number): boolean => {
    return Date.now() - timestamp < CACHE_TTL
  }
  
  /**
   * Получить чек из кеша (с проверкой TTL)
   */
  const getCachedCheck = (publicId: string): CheckResponse | null => {
    const entry = checksCache.value.get(publicId)
    
    if (!entry) return null
    
    // Проверить TTL
    if (!isCacheValid(entry.timestamp)) {
      checksCache.value.delete(publicId)
      return null
    }
    
    return entry.data
  }
  
  /**
   * Обновить чек в кеше
   */
  const updateCheckCache = (check: CheckResponse) => {
    checksCache.value.set(check.publicId, {
      data: check,
      timestamp: Date.now(),
    })
    
    // Обновить в userChecks если есть
    const index = userChecksData.value.findIndex(c => c.publicId === check.publicId)
    if (index !== -1) {
      userChecksData.value[index] = check
    } else {
      // Добавить если это новый чек
      userChecksData.value.push(check)
    }
  }
  
  /**
   * Удалить чек из кеша
   */
  const removeCheckFromCache = (publicId: string) => {
    checksCache.value.delete(publicId)
    
    // Удалить из userChecks
    const index = userChecksData.value.findIndex(c => c.publicId === publicId)
    if (index !== -1) {
      userChecksData.value.splice(index, 1)
    }
  }
  
  /**
   * Установить чеки по статусу
   */
  const setChecksByStatus = (status: string, checks: CheckResponse[]) => {
    checksByStatusCache.value.set(status, checks)
    
    // Обновить основной кеш
    for (const check of checks) {
      updateCheckCache(check)
    }
  }
  
  /**
   * Установить все чеки пользователя
   */
  const setUserChecks = (checks: CheckResponse[]) => {
    userChecksData.value = checks
    
    // Обновить основной кеш
    for (const check of checks) {
      checksCache.value.set(check.publicId, {
        data: check,
        timestamp: Date.now(),
      })
    }
  }

  // ==================== Loading State Management ====================
  
  /**
   * Установить loading state
   */
  const setLoading = (
    operation: keyof LoadingOperations,
    value: boolean,
    id?: string
  ) => {
    if (operation === 'create' || operation === 'userChecks') {
      loading.value[operation] = value
    } else if (id) {
      if (value) {
        loading.value[operation].set(id, true)
      } else {
        loading.value[operation].delete(id)
      }
    }
  }

  // ==================== Error State Management ====================
  
  /**
   * Установить ошибку
   */
  const setError = (
    operation: keyof ErrorOperations,
    error: Error,
    id?: string
  ) => {
    if (operation === 'create' || operation === 'userChecks') {
      errors.value[operation] = error
    } else if (id) {
      errors.value[operation].set(id, error)
    }
  }
  
  /**
   * Очистить ошибку
   */
  const clearError = (
    operation: keyof ErrorOperations,
    id?: string
  ) => {
    if (operation === 'create' || operation === 'userChecks') {
      errors.value[operation] = null
    } else if (id) {
      errors.value[operation].delete(id)
    }
  }
  
  /**
   * Очистить все ошибки
   */
  const clearAllErrors = () => {
    errors.value.create = null
    errors.value.userChecks = null
    errors.value.byId.clear()
    errors.value.byStatus.clear()
    errors.value.activate.clear()
    errors.value.cancel.clear()
  }

  // ==================== Reset & Cleanup ====================
  
  /**
   * Полная очистка store (при logout)
   */
  const clearAll = () => {
    checksCache.value.clear()
    checksByStatusCache.value.clear()
    userChecksData.value = []
    
    // Очистить loading states
    loading.value.create = false
    loading.value.userChecks = false
    loading.value.byId.clear()
    loading.value.byStatus.clear()
    loading.value.activate.clear()
    loading.value.cancel.clear()
    
    // Очистить errors
    clearAllErrors()
  }
  
  /**
   * Инвалидировать весь кеш (force refresh)
   */
  const invalidateCache = () => {
    checksCache.value.clear()
    checksByStatusCache.value.clear()
  }

  // ==================== Return (Public API) ====================
  
  return {
    // State
    userChecksData,
    loading,
    errors,
    
    // Computed
    userChecks,
    hasUserChecks,
    activeChecks,
    pendingChecks,
    completedChecks,
    checksByStatus,
    hasAnyLoading,
    hasAnyError,
    
    // Cache methods
    getCachedCheck,
    updateCheckCache,
    removeCheckFromCache,
    setChecksByStatus,
    setUserChecks,
    invalidateCache,
    
    // Loading methods
    setLoading,
    
    // Error methods
    setError,
    clearError,
    clearAllErrors,
    
    // Cleanup
    clearAll,
  }
})