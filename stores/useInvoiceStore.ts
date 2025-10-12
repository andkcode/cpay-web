// stores/useInvoiceStore.ts
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { useAuthStore } from './useAuthStore'
import type { InvoiceResponse } from '~/types/invoice'

/**
 * Invoice Store - централизованное управление состоянием инвойсов
 * - Реактивное кэширование данных
 * - Автоматическая синхронизация с auth state
 * - Оптимизированные updates и error handling
 */
export const useInvoiceStore = defineStore('invoice', () => {
  const authStore = useAuthStore()

  // ============ State ============
  
  // Single invoice cache (by publicId)
  const invoiceCache = ref<Map<string, InvoiceResponse>>(new Map())
  
  // User invoices list
  const userInvoices = ref<InvoiceResponse[]>([])
  
  // Invoices by status cache
  const invoicesByStatus = ref<Map<string, InvoiceResponse[]>>(new Map())
  
  // Loading states (fine-grained per operation)
  const loadingStates = ref<Map<string, boolean>>(new Map())
  
  // Error states (fine-grained per operation)
  const errorStates = ref<Map<string, string | null>>(new Map())
  
  // Last fetch timestamps (for cache invalidation)
  const lastFetchTime = ref<Map<string, number>>(new Map())
  
  // Cache TTL (5 minutes by default)
  const CACHE_TTL = 5 * 60 * 1000

  // ============ Computed ============
  
  const isLoading = computed(() => {
    return Array.from(loadingStates.value.values()).some(Boolean)
  })
  
  const hasErrors = computed(() => {
    return Array.from(errorStates.value.values()).some(err => err !== null)
  })
  
  const totalInvoicesCount = computed(() => userInvoices.value.length)
  
  // Get unique statuses from user invoices
  const availableStatuses = computed(() => {
    const statuses = new Set(userInvoices.value.map(inv => inv.status))
    return Array.from(statuses)
  })

  // ============ Helpers ============
  
  function setLoading(key: string, value: boolean) {
    loadingStates.value.set(key, value)
  }
  
  function setError(key: string, error: string | null) {
    errorStates.value.set(key, error)
  }
  
  function getLoading(key: string): boolean {
    return loadingStates.value.get(key) ?? false
  }
  
  function getError(key: string): string | null {
    return errorStates.value.get(key) ?? null
  }
  
  function isCacheValid(key: string): boolean {
    const timestamp = lastFetchTime.value.get(key)
    if (!timestamp) return false
    return Date.now() - timestamp < CACHE_TTL
  }
  
  function updateCacheTimestamp(key: string) {
    lastFetchTime.value.set(key, Date.now())
  }
  
  function clearCacheTimestamp(key: string) {
    lastFetchTime.value.delete(key)
  }

  // ============ Getters (from cache) ============
  
  function getInvoiceFromCache(publicId: string): InvoiceResponse | null {
    return invoiceCache.value.get(publicId) ?? null
  }
  
  function getInvoicesByStatusFromCache(status: string): InvoiceResponse[] | null {
    return invoicesByStatus.value.get(status) ?? null
  }

  // ============ Cache Management ============
  
  function addInvoiceToCache(invoice: InvoiceResponse) {
    invoiceCache.value.set(invoice.publicId, invoice)
    updateCacheTimestamp(`invoice:${invoice.publicId}`)
  }
  
  function removeInvoiceFromCache(publicId: string) {
    invoiceCache.value.delete(publicId)
    clearCacheTimestamp(`invoice:${publicId}`)
  }
  
  function updateInvoiceInCache(publicId: string, updates: Partial<InvoiceResponse>) {
    const existing = invoiceCache.value.get(publicId)
    if (existing) {
      invoiceCache.value.set(publicId, { ...existing, ...updates })
    }
  }
  
  function setUserInvoicesList(invoices: InvoiceResponse[]) {
    userInvoices.value = invoices
    updateCacheTimestamp('user:invoices')
    // Also update individual cache
    invoices.forEach(inv => addInvoiceToCache(inv))
  }
  
  function setInvoicesByStatusList(status: string, invoices: InvoiceResponse[]) {
    invoicesByStatus.value.set(status, invoices)
    updateCacheTimestamp(`status:${status}`)
    // Also update individual cache
    invoices.forEach(inv => addInvoiceToCache(inv))
  }
  
  function invalidateCache() {
    invoiceCache.value.clear()
    userInvoices.value = []
    invoicesByStatus.value.clear()
    lastFetchTime.value.clear()
  }
  
  function invalidateUserInvoices() {
    userInvoices.value = []
    clearCacheTimestamp('user:invoices')
  }
  
  function invalidateStatusCache(status?: string) {
    if (status) {
      invoicesByStatus.value.delete(status)
      clearCacheTimestamp(`status:${status}`)
    } else {
      invoicesByStatus.value.clear()
      // clear all status: timestamps
      Array.from(lastFetchTime.value.keys())
        .filter(k => k.startsWith('status:'))
        .forEach(k => lastFetchTime.value.delete(k))
    }
  }

  // ============ State Management Actions ============
  
  /**
   * Updates invoice in all relevant caches (single, list, status list)
   */
  function syncInvoiceAcrossCaches(invoice: InvoiceResponse) {
    // Update single cache
    addInvoiceToCache(invoice)
    
    // Update in user invoices list if exists
    const userIdx = userInvoices.value.findIndex(inv => inv.publicId === invoice.publicId)
    if (userIdx !== -1) {
      userInvoices.value[userIdx] = invoice
    }
    
    // Update in status lists if exists
    invoicesByStatus.value.forEach((list, status) => {
      const statusIdx = list.findIndex(inv => inv.publicId === invoice.publicId)
      if (statusIdx !== -1) {
        list[statusIdx] = invoice
      }
    })
  }
  
  /**
   * Removes invoice from all caches
   */
  function removeInvoiceFromAllCaches(publicId: string) {
    removeInvoiceFromCache(publicId)
    
    // Remove from user list
    userInvoices.value = userInvoices.value.filter(inv => inv.publicId !== publicId)
    
    // Remove from status lists
    invoicesByStatus.value.forEach((list, status) => {
      invoicesByStatus.value.set(
        status,
        list.filter(inv => inv.publicId !== publicId)
      )
    })
  }

  // ============ Reset on logout ============
  
  function resetStore() {
    invalidateCache()
    loadingStates.value.clear()
    errorStates.value.clear()
  }

  // Watch auth state and reset store on logout
  watch(
    () => authStore.isAuthenticated,
    (authenticated) => {
      if (!authenticated) {
        resetStore()
      }
    }
  )

  return {
    // State
    invoiceCache,
    userInvoices,
    invoicesByStatus,
    loadingStates,
    errorStates,
    
    // Computed
    isLoading,
    hasErrors,
    totalInvoicesCount,
    availableStatuses,
    
    // Getters
    getInvoiceFromCache,
    getInvoicesByStatusFromCache,
    getLoading,
    getError,
    isCacheValid,
    
    // Cache management
    addInvoiceToCache,
    removeInvoiceFromCache,
    updateInvoiceInCache,
    setUserInvoicesList,
    setInvoicesByStatusList,
    syncInvoiceAcrossCaches,
    removeInvoiceFromAllCaches,
    invalidateCache,
    invalidateUserInvoices,
    invalidateStatusCache,
    
    // Helpers
    setLoading,
    setError,
    updateCacheTimestamp,
    
    // Actions
    resetStore,
  }
})