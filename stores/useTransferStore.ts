// stores/useTransferStore.ts
import { defineStore } from 'pinia'
import { shallowRef, computed } from 'vue'
import { useTransferApi, handleApiError, ApiError, Transfer } from '@/composables/useTransferApi'
import { useAuthStore } from '@/stores/useAuthStore'

/**
 * Pinia store: transfer
 * - state/getters/actions разделены
 * - имена методов и интерфейсы сохранены
 * - строгая типизация, отсутствие any
 */
export const useTransferStore = defineStore('transfer', {
  // ===== STATE =====
  state: (): {
    transfers: ReturnType<typeof shallowRef> extends infer R ? R : unknown
    isLoading: boolean
    transferError: string | null
    lastFetched: number | null
  } => ({
    // shallowRef уменьшает стоимость реактивности для коллекций объектов,
    // т.к. мы не хотим глубокую рекурсивную наблюдаемость на каждом поле Transfer
    transfers: shallowRef<Transfer[]>([]),
    isLoading: false,
    transferError: null,
    lastFetched: null,
  }),

  // ===== GETTERS =====
  getters: {
    hasTransfers: (state) => Array.isArray(state.transfers) && state.transfers.length > 0,
    isCacheValid: (state) => {
      const ttlMs = 1000 * 60 * 5 // 5 minutes
      return !!state.lastFetched && Date.now() - state.lastFetched < ttlMs
    },
    hasError: (state) => !!state.transferError,
    sortedTransfers: (state): Transfer[] => {
      // безопасная копия + сортировка по createdAt (desc)
      const arr = Array.isArray(state.transfers) ? [...(state.transfers as Transfer[])] : []
      return arr.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    },
    // helper to get transfer by id
    getTransferByIdFromState: (state) => {
      return (id: number) => (state.transfers as Transfer[]).find((t) => t.id === id) ?? null
    },
  },

  // ===== ACTIONS =====
  actions: {
    /**
     * fetchTransfers
     * - options.force?: boolean — принудительное обновление, минует кеш
     */
    async fetchTransfers(options?: { force?: boolean }): Promise<void> {
      const force = options?.force ?? false
      // быстрые проверки кеша/аутентификации
      if (!force && this.isCacheValid && this.hasTransfers) return

      const auth = useAuthStore()
      if (!auth.isAuthenticated) {
        const msg = 'Not authenticated'
        this.transferError = msg
        throw new ApiError(msg, { status: 'unauthenticated' })
      }

      const api = useTransferApi()
      try {
        this.isLoading = true
        this.transferError = null
        const data = await api.getUserTransfers()
        // присвоение в shallowRef
        this.transfers = data
        this.lastFetched = Date.now()
      } catch (err) {
        const apiErr = handleApiError(err)
        this.transferError = apiErr.message
        // логирование в консоль — допустимо на уровне store
        console.error('[TransferStore] fetchTransfers failed:', apiErr)
        // НЕ бросаем дальше, если хотим, чтобы UI просто получил transferError;
        // но поведение сохраняется — в исходнике ошибка логировалась и не пробрасывалась
      } finally {
        this.isLoading = false
      }
    },

    /**
     * fetchTransferById
     * - Получает трансфер и обновляет локальный массив (merge/insert)
     */
    async fetchTransferById(id: number): Promise<Transfer | null> {
      const auth = useAuthStore()
      if (!auth.isAuthenticated) {
        const msg = 'Not authenticated'
        this.transferError = msg
        throw new ApiError(msg, { status: 'unauthenticated' })
      }

      const api = useTransferApi()
      try {
        this.isLoading = true
        this.transferError = null
        const transfer = await api.getTransferById(id)

        // merge/update local cache
        const existingIndex = (this.transfers as Transfer[]).findIndex((t) => t.id === transfer.id)
        if (existingIndex !== -1) {
          // обновляем конкретный элемент - сохраняем shallowRef
          const copy = [...(this.transfers as Transfer[])]
          copy[existingIndex] = transfer
          this.transfers = copy
        } else {
          this.transfers = [transfer, ...(this.transfers as Transfer[])]
        }

        return transfer
      } catch (err) {
        const apiErr = handleApiError(err)
        this.transferError = apiErr.message
        console.error('[TransferStore] fetchTransferById failed:', apiErr)
        return null
      } finally {
        this.isLoading = false
      }
    },

    /**
     * createTransfer
     * - Создаёт трансфер через API и добавляет его в state
     */
    async createTransfer(data: {
      receiverTelegramId: number
      tokenSymbol: string
      amount: number
    }): Promise<Transfer | null> {
      const auth = useAuthStore()
      if (!auth.isAuthenticated) {
        const msg = 'Not authenticated'
        this.transferError = msg
        throw new ApiError(msg, { status: 'unauthenticated' })
      }

      const api = useTransferApi()
      try {
        this.isLoading = true
        this.transferError = null
        const newTransfer = await api.createTransfer(data)
        // prepend
        this.transfers = [newTransfer, ...(this.transfers as Transfer[])]
        return newTransfer
      } catch (err) {
        const apiErr = handleApiError(err)
        this.transferError = apiErr.message
        console.error('[TransferStore] createTransfer failed:', apiErr)
        return null
      } finally {
        this.isLoading = false
      }
    },

    clearTransfers() {
      this.transfers = []
      this.transferError = null
      this.lastFetched = null
      this.isLoading = false
    },

    invalidateCache() {
      this.lastFetched = null
    },
  },
})
