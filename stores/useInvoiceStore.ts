// stores/useInvoiceStore.ts
import { defineStore } from 'pinia'
import { ref, computed, reactive, watch } from 'vue'
import type { Ref } from 'vue'
import { useAuthStore } from './useAuthStore' // ваш store auth
import { useAuthApi } from '@/composables/useAuthApi' // предполагается, что у вас есть этот composable
import type { InvoiceRequest, InvoiceResponse } from '~/types/invoice'

/**
 * Minimal promise mutex to prevent race conditions when mutating store state.
 */
class SimpleMutex {
  private _locking: Promise<void> = Promise.resolve()
  lock<T>(fn: () => Promise<T> | T): Promise<T> {
    const p = this._locking.then(() => Promise.resolve(fn()))
    this._locking = p.then(() => undefined, () => undefined)
    return p
  }
}

const mutex = new SimpleMutex()

type InvoiceMap = Record<string, InvoiceResponse>

export const useInvoiceStore = defineStore('invoice', () => {
  // minimal reactive state
  const byId = ref<Record<string, InvoiceResponse>>({}) // normalized
  const lists = ref<Record<string, string[]>>({}) // status -> [publicId,...]
  const loading = ref(false)
  const error = ref<string | null>(null)

  // meta for caching/memoization
  const meta = reactive({
    lastFetchedByStatus: {} as Record<string, number>,
    lastFetchedByUser: 0,
    cacheTTL: 60_000, // ms, default 60s (поменяйте при необходимости)
  })

  // helpers
  const authApi = useAuthApi()
  const authStore = useAuthStore()

  const isEmpty = computed(() => Object.keys(byId.value).length === 0)

  // normalize helpers
  function upsertInvoices(invoices: InvoiceResponse[]) {
    return mutex.lock(() => {
      let changed = false
      const storeCopy = { ...byId.value }
      for (const inv of invoices) {
        const id = inv.publicId || '' + (inv.id ?? '')
        if (!id) continue
        const old = storeCopy[id]
        // shallow compare minimal fields to avoid unnecessary writes
        if (!old || JSON.stringify(old) !== JSON.stringify(inv)) {
          storeCopy[id] = inv
          changed = true
        }
      }
      if (changed) byId.value = storeCopy
      return changed
    })
  }

  function upsertInvoice(inv: InvoiceResponse) {
    return mutex.lock(() => {
      const id = inv.publicId || '' + (inv.id ?? '')
      if (!id) return false
      const copy = { ...byId.value }
      const old = copy[id]
      if (!old || JSON.stringify(old) !== JSON.stringify(inv)) {
        copy[id] = inv
        byId.value = copy
        return true
      }
      return false
    })
  }

  function setListForStatus(status: string, ids: string[]) {
    return mutex.lock(() => {
      const copy = { ...lists.value }
      copy[status] = ids
      lists.value = copy
    })
  }

  function clearAll() {
    return mutex.lock(() => {
      byId.value = {}
      lists.value = {}
      meta.lastFetchedByUser = 0
      meta.lastFetchedByStatus = {}
    })
  }

  // cache validator
  function isCacheFresh(ts: number) {
    return Date.now() - ts < meta.cacheTTL
  }

  // network helpers — all go through authApi.fetchWithJwt for unified token handling
  async function fetchUserInvoices(force = false): Promise<InvoiceResponse[]> {
    loading.value = true
    error.value = null
    try {
      if (!force && meta.lastFetchedByUser && isCacheFresh(meta.lastFetchedByUser)) {
        // return cached values
        const ids = Object.keys(byId.value)
        const cached = ids.map((id) => byId.value[id])
        loading.value = false
        return cached
      }

      const res = await authApi.fetchWithJwt<InvoiceResponse[]>('/invoices/user', { method: 'GET' })
      if (!res || !res.data) throw new Error(res?.message || 'Empty response')
      upsertInvoices(res.data)
      meta.lastFetchedByUser = Date.now()
      loading.value = false
      return res.data
    } catch (e: any) {
      loading.value = false
      error.value = e?.message || String(e)
      throw e
    }
  }

  async function fetchInvoicesByStatus(status: string, force = false): Promise<InvoiceResponse[]> {
    loading.value = true
    error.value = null
    try {
      const last = meta.lastFetchedByStatus[status] || 0
      if (!force && last && isCacheFresh(last) && Array.isArray(lists.value[status]) && lists.value[status].length > 0) {
        const ids = lists.value[status]
        const cached = ids.map((id) => byId.value[id]).filter(Boolean)
        loading.value = false
        return cached
      }

      const res = await authApi.fetchWithJwt<InvoiceResponse[]>(
        `/invoices/status?status=${encodeURIComponent(status)}`,
        { method: 'GET' }
      )
      if (!res || !res.data) throw new Error(res?.message || 'Empty response')
      upsertInvoices(res.data)
      // store list order
      const ids = res.data.map((i) => i.publicId || '' + (i.id ?? ''))
      setListForStatus(status, ids)
      meta.lastFetchedByStatus[status] = Date.now()
      loading.value = false
      return res.data
    } catch (e: any) {
      loading.value = false
      error.value = e?.message || String(e)
      throw e
    }
  }

  async function getInvoiceById(publicId: string, force = false): Promise<InvoiceResponse> {
    loading.value = true
    error.value = null
    try {
      const existing = byId.value[publicId]
      if (!force && existing) {
        loading.value = false
        return existing
      }

      const res = await authApi.fetchWithJwt<InvoiceResponse>(`/invoices/${encodeURIComponent(publicId)}`, {
        method: 'GET',
      })
      if (!res || !res.data) throw new Error(res?.message || 'Empty response')
      upsertInvoice(res.data)
      loading.value = false
      return res.data
    } catch (e: any) {
      loading.value = false
      error.value = e?.message || String(e)
      throw e
    }
  }

  async function createInvoice(payload: InvoiceRequest): Promise<InvoiceResponse> {
    loading.value = true
    error.value = null
    try {
      const res = await authApi.fetchWithJwt<InvoiceResponse>('/invoices/create', {
        method: 'POST',
        body: payload,
      })
      if (!res || !res.data) throw new Error(res?.message || 'Empty response')
      // optimistic: insert to byId and to user list head
      upsertInvoice(res.data)
      // prepend to user list (if exists)
      const userListIds = Object.keys(byId.value) // keep minimal changes; user can refetch if needed
      meta.lastFetchedByUser = Date.now() // mark user list as fresh-ish
      loading.value = false
      return res.data
    } catch (e: any) {
      loading.value = false
      error.value = e?.message || String(e)
      throw e
    }
  }

  async function activateInvoice(publicId: string): Promise<InvoiceResponse> {
    loading.value = true
    error.value = null
    try {
      const res = await authApi.fetchWithJwt<InvoiceResponse>(`/invoices/activate?publicId=${encodeURIComponent(publicId)}`, {
        method: 'POST',
      })
      if (!res || !res.data) throw new Error(res?.message || 'Empty response')
      upsertInvoice(res.data)
      // the invoice might move between status lists; keep it simple — caller can refetch lists if needed
      loading.value = false
      return res.data
    } catch (e: any) {
      loading.value = false
      error.value = e?.message || String(e)
      throw e
    }
  }

  async function cancelInvoice(publicId: string): Promise<InvoiceResponse> {
    loading.value = true
    error.value = null
    try {
      const res = await authApi.fetchWithJwt<InvoiceResponse>(`/invoices/cancel?publicId=${encodeURIComponent(publicId)}`, {
        method: 'POST',
      })
      if (!res || !res.data) throw new Error(res?.message || 'Empty response')
      upsertInvoice(res.data)
      loading.value = false
      return res.data
    } catch (e: any) {
      loading.value = false
      error.value = e?.message || String(e)
      throw e
    }
  }

  // Hot update on auth token change: clear cache on logout or when token disappears.
  if (process.client) {
    // tokenRef is exported in your auth store
    watch(
      () => authStore.tokenRef,
      (newRef) => {
        const tokenValue = newRef?.value ?? null
        if (!tokenValue) {
          // logged out -> clear minimal cached data
          clearAll()
        } else {
          // token changed (relogin / refresh) -> we can optionally mark cache stale
          meta.lastFetchedByUser = 0
          meta.lastFetchedByStatus = {}
        }
      },
      { immediate: false, deep: false }
    )
  }

  return {
    // state
    byId,
    lists,
    loading,
    error,
    meta,

    // computed
    isEmpty,

    // actions
    fetchUserInvoices,
    fetchInvoicesByStatus,
    getInvoiceById,
    createInvoice,
    activateInvoice,
    cancelInvoice,
    clearAll,
    upsertInvoice,
    upsertInvoices,
  }
})
