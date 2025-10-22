// composables/useTransferApi.ts
import { ref } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'

/**
 * ====== API Response Types ======
 * (Имена интерфейсов оставлены как в исходнике)
 */
interface BaseResponse<T = unknown> {
  status: string
  message?: string
  data?: T
  success?: boolean
}

export interface Transfer {
  id: number
  senderTelegramId: number
  receiverTelegramId: number
  tokenSymbol: string
  amount: number
  fee: number
  createdAt: string
  status: string
}

interface TransferResponse extends BaseResponse<Transfer> {}
interface TransfersResponse extends BaseResponse<Transfer[]> {}

export interface CreateTransferRequest {
  receiverTelegramId: number
  tokenSymbol: string
  amount: number
}

/**
 * Простая типизированная ошибка API для унифицированной обработки
 */
export class ApiError extends Error {
  public code?: string | number
  public status?: string
  constructor(message: string, opts?: { code?: string | number; status?: string }) {
    super(message)
    this.name = 'ApiError'
    if (opts?.code) this.code = opts.code
    if (opts?.status) this.status = opts.status
  }
}

/**
 * handleApiError — централизованный парсер ошибок для composable-ов и store
 */
export function handleApiError(err: unknown): ApiError {
  // простая, но надёжная детекция сообщения
  if (!err) return new ApiError('Unknown error')

  if (err instanceof ApiError) return err

  if (err instanceof Error) {
    return new ApiError(err.message)
  }

  try {
    // try to parse any structure-like response
    const obj = err as Record<string, any>
    const msg = obj?.message ?? obj?.error ?? JSON.stringify(obj)
    return new ApiError(String(msg))
  } catch {
    return new ApiError('Unknown error')
  }
}

/**
 * ====== useTransferApi Composable ======
 * Low-level API wrapper for transfer-related endpoints
 * - Uses useAuthApi for JWT handling (auto refresh)
 * - Does NOT manage store state — that's the store's responsibility
 */
export function useTransferApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  // локальный флаг (read-only) — может быть полезен для UI при вызове напрямую из компонента
  const isFetching = ref(false)

  async function createTransfer(data: CreateTransferRequest): Promise<Transfer> {
    if (!isAuthenticated.value) {
      throw new ApiError('Not authenticated', { status: 'unauthenticated' })
    }

    if (!data?.receiverTelegramId || !data?.tokenSymbol || !data?.amount) {
      throw new ApiError('Invalid transfer data', { status: 'validation_error' })
    }

    try {
      isFetching.value = true
      const res = await fetchWithJwt<TransferResponse>('/transfers/create', {
        method: 'POST',
        body: data,
      })

      if (!res || !res.data) {
        throw new ApiError(res?.message ?? 'Failed to create transfer')
      }

      return res.data
    } catch (err) {
      throw handleApiError(err)
    } finally {
      isFetching.value = false
    }
  }

  async function getTransferById(id: number): Promise<Transfer> {
    if (!isAuthenticated.value) {
      throw new ApiError('Not authenticated', { status: 'unauthenticated' })
    }

    if (!id) {
      throw new ApiError('Transfer ID is required', { status: 'validation_error' })
    }

    try {
      isFetching.value = true
      const res = await fetchWithJwt<TransferResponse>(`/transfers/${id}`, {
        method: 'GET',
      })

      if (!res || !res.data) {
        throw new ApiError(res?.message ?? 'Transfer not found', { status: 'not_found' })
      }

      return res.data
    } catch (err) {
      throw handleApiError(err)
    } finally {
      isFetching.value = false
    }
  }

  async function getUserTransfers(): Promise<Transfer[]> {
    if (!isAuthenticated.value) {
      throw new ApiError('Not authenticated', { status: 'unauthenticated' })
    }

    try {
      isFetching.value = true
      const res = await fetchWithJwt<TransfersResponse>('/transfers/user', {
        method: 'GET',
      })

      return res?.data ?? []
    } catch (err) {
      throw handleApiError(err)
    } finally {
      isFetching.value = false
    }
  }

  return {
    createTransfer,
    getTransferById,
    getUserTransfers,
    isAuthenticated,
    // read-only indicator
    isFetching: readonly(isFetching),
  }
}

/**
 * ====== useFullTransferApi Composable ======
 * High-level wrapper keeping backward compatibility (альясы)
 */
export function useFullTransferApi() {
  const api = useTransferApi()

  return {
    ...api,
    fetchAllTransfers: api.getUserTransfers,
    fetchTransferById: api.getTransferById,
    sendTransfer: api.createTransfer,
  }
}
