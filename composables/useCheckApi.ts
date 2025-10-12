// composables/useCheckApi.ts
import { useAuthApi } from './useAuthApi'
import { useCheckStore } from '@/stores/useCheckStore'
import type { CheckRequest, CheckResponse } from '~/types/invoice'

/**
 * Composable для работы с Check API
 * 
 * Особенности:
 * - Использует fetchWithJwt из useAuthApi (авто-refresh токена)
 * - Интегрирован с Pinia store для реактивности
 * - Оптимизированное кеширование
 * - Гранулярные loading states
 * - Production-ready error handling
 */
export function useCheckApi() {
  const { fetchWithJwt } = useAuthApi()
  const store = useCheckStore()

  /**
   * Создать новый чек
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
      
      // Обновить кеш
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
   * Активировать чек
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
   * Отменить чек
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
   * С оптимизированным кешированием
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
   * С кешированием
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
   * С кешированием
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

  /**
   * Удалить чек из локального кеша
   * (не делает API запрос, только локальная операция)
   */
  const removeCheckFromCache = (publicId: string) => {
    store.removeCheckFromCache(publicId)
  }

  /**
   * Очистить все данные (при logout)
   */
  const clearAllChecks = () => {
    store.clearAll()
  }

  /**
   * Получить loading state для конкретной операции
   */
  const isLoading = (type: 'create' | 'userChecks'): boolean => {
    return store.loading[type]
  }

  const isLoadingById = (publicId: string): boolean => {
    return store.loading.byId.has(publicId)
  }

  const isLoadingByStatus = (status: string): boolean => {
    return store.loading.byStatus.has(status)
  }

  const isActivating = (publicId: string): boolean => {
    return store.loading.activate.has(publicId)
  }

  const isCanceling = (publicId: string): boolean => {
    return store.loading.cancel.has(publicId)
  }

  /**
   * Получить ошибку для конкретной операции
   */
  const getError = (type: 'create' | 'userChecks'): Error | null => {
    return store.errors[type]
  }

  const getErrorById = (publicId: string): Error | null => {
    return store.errors.byId.get(publicId) ?? null
  }

  const getErrorByStatus = (status: string): Error | null => {
    return store.errors.byStatus.get(status) ?? null
  }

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
    clearAllChecks,
    
    // Loading helpers
    isLoading,
    isLoadingById,
    isLoadingByStatus,
    isActivating,
    isCanceling,
    
    // Error helpers
    getError,
    getErrorById,
    getErrorByStatus,
    
    // Direct store access (для реактивности в компонентах)
    store,
  }
}