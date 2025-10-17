import { useAuthApi } from '@/composables/useAuthApi'

/**
 * ====== API Response Types ======
 */
interface BaseResponse<T = any> {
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

interface TransferResponse {
  status: string
  data: Transfer
  message?: string
}

interface TransfersResponse {
  status: string
  data: Transfer[]
  message?: string
}

export interface CreateTransferRequest {
  receiverTelegramId: number
  tokenSymbol: string
  amount: number
}

/**
 * ====== useTransferApi Composable ======
 * Low-level API wrapper for transfer-related endpoints
 * - Uses useAuthApi for JWT handling (auto refresh)
 * - Does NOT manage state — that’s the store’s job
 */
export function useTransferApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()

  /**
   * Create a new transfer
   * POST /transfers/create
   */
  async function createTransfer(data: CreateTransferRequest): Promise<Transfer> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!data?.receiverTelegramId || !data?.tokenSymbol || !data?.amount) {
      throw new Error('Invalid transfer data')
    }

    try {
      const response = await fetchWithJwt<TransferResponse>('/transfers/create', {
        method: 'POST',
        body: data,
      })

      const transfer = response?.data
      if (!transfer) {
        throw new Error(response?.message || 'Failed to create transfer')
      }

      return transfer
    } catch (err: any) {
      console.error('createTransfer error:', err)
      throw new Error(err?.message || 'Transfer creation failed')
    }
  }

  /**
   * Get a specific transfer by ID
   * GET /transfers/{id}
   */
  async function getTransferById(id: number): Promise<Transfer> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    if (!id) {
      throw new Error('Transfer ID is required')
    }

    try {
      const response = await fetchWithJwt<TransferResponse>(`/transfers/${id}`, {
        method: 'GET',
      })

      const transfer = response?.data
      if (!transfer) {
        throw new Error('Transfer not found')
      }

      return transfer
    } catch (err: any) {
      console.error(`getTransferById(${id}) error:`, err)
      throw new Error(err?.message || 'Failed to fetch transfer')
    }
  }

  /**
   * Get all user transfers
   * GET /transfers/user
   */
  async function getUserTransfers(): Promise<Transfer[]> {
    if (!isAuthenticated.value) {
      throw new Error('Not authenticated')
    }

    try {
      const response = await fetchWithJwt<TransfersResponse>('/transfers/user', {
        method: 'GET',
      })

      return response?.data ?? []
    } catch (err: any) {
      console.error('getUserTransfers error:', err)
      throw new Error(err?.message || 'Failed to fetch user transfers')
    }
  }

  return {
    createTransfer,
    getTransferById,
    getUserTransfers,
    isAuthenticated,
  }
}

/**
 * ====== useFullTransferApi Composable ======
 * High-level wrapper combining API with store integration
 * Use this in components for automatic state management
 */
export function useFullTransferApi() {
  const api = useTransferApi()

  return {
    ...api,
    // Optional backward compatibility aliases
    fetchAllTransfers: api.getUserTransfers,
    fetchTransferById: api.getTransferById,
    sendTransfer: api.createTransfer,
  }
}
