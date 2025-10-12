// composables/useCheckApi.ts
import { useAuthApi } from './useAuthApi'
import { useCheckStore } from '@/stores/useCheckStore'
import type { CheckRequest, CheckResponse } from '~/types/invoice'

/**
 * Composable для работы с Check API
 * 
 * Архитектура:
 * - Thin слой над API (бизнес-логика в store)
 * - Использует fetchWithJwt (авто-refresh токена)
 * - Интегрирован с Pinia для реактивности
 * - Оптимизированное кеширование с TTL
 * - Production-ready error handling
 * - Type-safe операции
 * 
 * @example
 * const { createCheck, getUserChecks, isLoading } = useCheckApi()
 * const checks = await getUserChecks()
 */
export function useCheckApi() {
  const { fetchWithJwt } = useAuthApi()
  const store = useCheckStore()

  // ==================== API Methods ====================
  
  /**
   * Создать новый чек
   * @throws {Error} При ошибке создания
   */
  const createCheck = async (payload: CheckRequest): Promise<CheckResponse> => {
    store.setLoading('create', true)
    store.clearError('create')
    
    try {
      const response = await fetchWithJwt<CheckResponse>('/checks/create', {
        method: 'POST',
        body: payload,
      })
      
      if (!response.data) {
        throw new Error(response.message || 'Failed to create check')
      }
      
      // Обновить кеш и userChecks
      store.updateCheckCache(response.data)
      
      return response.data
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Create check failed')
      store.setError('create', err)
      throw err
    } finally {
      store.setLoading('create', false)
    }
  }

  /**
   * Активировать чек (перевести в ACTIVE)
   * @throws {Error} При ошибке активации
   */
  const activateCheck = async (publicId: string): Promise<CheckResponse> => {
    store.setLoading('activate', true, publicId)
    store.clearError('activate', publicId)
    
    try {
      const response = await fetchWithJwt<CheckResponse>('/checks/activate', {
        method: 'POST',
        params: { publicId },
      })
      
      if (!response.data) {
        throw new Error(response.message || 'Failed to activate check')
      }
      
      // Обновить кеш
      store.updateCheckCache(response.data)
      
      return response.data
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Activate check failed')
      store.setError('activate', err, publicId)
      throw err
    } finally {
      store.setLoading('activate', false, publicId)
    }
  }

  /**
   * Отменить чек (перевести в CANCELLED)
   * @throws {Error} При ошибке отмены
   */
  const cancelCheck = async (publicId: string): Promise<CheckResponse> => {
    store.setLoading('cancel', true, publicId)
    store.clearError('cancel', publicId)
    
    try {
      const response = await fetchWithJwt<CheckResponse>('/checks/cancel', {
        method: 'POST',
        params: { publicId },
      })
      
      if (!response.data) {
        throw new Error(response.message || 'Failed to cancel check')
      }
      
      // Обновить кеш
      store.updateCheckCache(response.data)
      
      return response.data
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Cancel check failed')
      store.setError('cancel', err, publicId)
      throw err
    } finally {
      store.setLoading('cancel', false, publicId)
    }
  }

  /**
   * Получить чек по publicId
   * 
   * @param publicId - ID чека
   * @param options.forceRefresh - Игнорировать кеш и загрузить с сервера
   * @throws {Error} При ошибке загрузки
   */
  const getCheckById = async (
    publicId: string,
    options?: { forceRefresh?: boolean }
  ): Promise<CheckResponse> => {
    // Проверить кеш (если не требуется force refresh)
    if (!options?.forceRefresh) {
      const cached = store.getCachedCheck(publicId)
      if (cached) {
        return cached
      }
    }
    
    store.setLoading('byId', true, publicId)
    store.clearError('byId', publicId)
    
    try {
      const response = await fetchWithJwt<CheckResponse>(`/checks/${publicId}`, {
        method: 'GET',
      })
      
      if (!response.data) {
        throw new Error(response.message || 'Check not found')
      }
      
      // Обновить кеш
      store.updateCheckCache(response.data)
      
      return response.data
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Get check failed')
      store.setError('byId', err, publicId)
      throw err
    } finally {
      store.setLoading('byId', false, publicId)
    }
  }

  /**
   * Получить чеки по статусу
   * 
   * @param status - Статус чека (PENDING, ACTIVE, COMPLETED, CANCELLED)
   * @param options.forceRefresh - Игнорировать кеш
   * @throws {Error} При ошибке загрузки
   */
  const getChecksByStatus = async (
    status: string,
    options?: { forceRefresh?: boolean }
  ): Promise<CheckResponse[]> => {
    // Проверить кеш
    if (!options?.forceRefresh) {
      const cached = store.checksByStatus.get(status)
      if (cached && cached.length > 0) {
        return cached
      }
    }
    
    store.setLoading('byStatus', true, status)
    store.clearError('byStatus', status)
    
    try {
      const response = await fetchWithJwt<CheckResponse[]>('/checks/status', {
        method: 'GET',
        params: { status },
      })
      
      // API возвращает BaseResponse<T[]>, данные в response.data
      const checks = response.data || []
      
      // Обновить кеш
      store.setChecksByStatus(status, checks)
      
      return checks
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Get checks by status failed')
      store.setError('byStatus', err, status)
      throw err
    } finally {
      store.setLoading('byStatus', false, status)
    }
  }

  /**
   * Получить все чеки пользователя
   * 
   * @param options.forceRefresh - Игнорировать кеш
   * @throws {Error} При ошибке загрузки
   */
  const getUserChecks = async (
    options?: { forceRefresh?: boolean }
  ): Promise<CheckResponse[]> => {
    // Проверить кеш
    if (!options?.forceRefresh && store.hasUserChecks) {
      return store.userChecks
    }
    
    store.setLoading('userChecks', true)
    store.clearError('userChecks')
    
    try {
      const response = await fetchWithJwt<CheckResponse[]>('/checks/user', {
        method: 'GET',
      })
      
      const checks = response.data || []
      
      // Обновить store
      store.setUserChecks(checks)
      
      return checks
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Get user checks failed')
      store.setError('userChecks', err)
      throw err
    } finally {
      store.setLoading('userChecks', false)
    }
  }

  // ==================== Cache Management ====================
  
  /**
   * Удалить чек из локального кеша
   * (не делает API запрос, только локальная операция)
   */
  const removeCheckFromCache = (publicId: string) => {
    store.removeCheckFromCache(publicId)
  }

  /**
   * Инвалидировать весь кеш
   * (следующий запрос будет загружен с сервера)
   */
  const invalidateCache = () => {
    store.invalidateCache()
  }

  /**
   * Очистить все данные (при logout)
   */
  const clearAllChecks = () => {
    store.clearAll()
  }

  // ==================== Loading State Helpers ====================
  
  /**
   * Проверить loading для глобальных операций
   */
  const isLoading = (type: 'create' | 'userChecks'): boolean => {
    return store.loading[type]
  }

  /**
   * Проверить loading для конкретного чека
   */
  const isLoadingById = (publicId: string): boolean => {
    return store.loading.byId.has(publicId)
  }

  /**
   * Проверить loading для статуса
   */
  const isLoadingByStatus = (status: string): boolean => {
    return store.loading.byStatus.has(status)
  }

  /**
   * Проверить активацию чека
   */
  const isActivating = (publicId: string): boolean => {
    return store.loading.activate.has(publicId)
  }

  /**
   * Проверить отмену чека
   */
  const isCanceling = (publicId: string): boolean => {
    return store.loading.cancel.has(publicId)
  }

  /**
   * Проверить любую loading операцию
   */
  const hasAnyLoading = (): boolean => {
    return store.hasAnyLoading
  }

  // ==================== Error State Helpers ====================
  
  /**
   * Получить ошибку для глобальных операций
   */
  const getError = (type: 'create' | 'userChecks'): Error | null => {
    return store.errors[type]
  }

  /**
   * Получить ошибку для конкретного чека
   */
  const getErrorById = (publicId: string): Error | null => {
    return store.errors.byId.get(publicId) ?? null
  }

  /**
   * Получить ошибку для статуса
   */
  const getErrorByStatus = (status: string): Error | null => {
    return store.errors.byStatus.get(status) ?? null
  }

  /**
   * Получить ошибку активации
   */
  const getActivateError = (publicId: string): Error | null => {
    return store.errors.activate.get(publicId) ?? null
  }

  /**
   * Получить ошибку отмены
   */
  const getCancelError = (publicId: string): Error | null => {
    return store.errors.cancel.get(publicId) ?? null
  }

  /**
   * Очистить все ошибки
   */
  const clearAllErrors = () => {
    store.clearAllErrors()
  }

  // ==================== Return (Public API) ====================
  
  return {
    // API methods
    createCheck,
    activateCheck,
    cancelCheck,
    getCheckById,
    getChecksByStatus,
    getUserChecks,
    
    // Cache management
    removeCheckFromCache,
    invalidateCache,
    clearAllChecks,
    
    // Loading helpers
    isLoading,
    isLoadingById,
    isLoadingByStatus,
    isActivating,
    isCanceling,
    hasAnyLoading,
    
    // Error helpers
    getError,
    getErrorById,
    getErrorByStatus,
    getActivateError,
    getCancelError,
    clearAllErrors,
    
    // Direct store access (для реактивности в компонентах)
    store,
  }
}