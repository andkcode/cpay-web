// test/useDepositHistoryApi.spec.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useDepositHistoryApi } from '@/composables/useDepositHistoryApi'
import { useAuthApi } from '@/composables/useAuthApi'
import { $fetch } from 'ofetch'
import { useRuntimeConfig } from '#app'

vi.mock('ofetch', () => ({ $fetch: vi.fn() }))
vi.mock('@/composables/useAuthApi')
vi.mock('#app', () => ({ useRuntimeConfig: vi.fn() }))

describe('useDepositHistoryApi', () => {
  const mockConfig = { public: { apiBase: 'https://api.test' } }
  const getTokenMock = vi.fn()
  const issueSecureJwtMock = vi.fn()

  beforeEach(() => {
    ;(useRuntimeConfig as unknown as vi.Mock).mockReturnValue(mockConfig)
    ;(useAuthApi as unknown as vi.Mock).mockReturnValue({
      getToken: getTokenMock,
      issueSecureJwt: issueSecureJwtMock,
    })
    vi.clearAllMocks()
  })

  describe('fetchWithAuth behavior', () => {
    it('should use existing token if available', async () => {
      getTokenMock.mockReturnValue('existing-token')
      ;($fetch as unknown as vi.Mock).mockResolvedValue('ok')

      const { getUserDeposits } = useDepositHistoryApi()
      const result = await getUserDeposits()

      expect($fetch).toHaveBeenCalledWith(
        `${mockConfig.public.apiBase}/deposits/user`,
        expect.objectContaining({
          headers: { Authorization: 'Bearer existing-token' },
        })
      )
      expect(result).toBe('ok')
      expect(issueSecureJwtMock).not.toHaveBeenCalled()
    })

    it('should issue new token if none exists', async () => {
      getTokenMock.mockReturnValue(undefined)
      issueSecureJwtMock.mockResolvedValue({ bearer: 'new-token' })
      ;($fetch as unknown as vi.Mock).mockResolvedValue('ok')

      const { getUserDeposits } = useDepositHistoryApi()
      const result = await getUserDeposits()

      expect(issueSecureJwtMock).toHaveBeenCalled()
      expect($fetch).toHaveBeenCalledWith(
        `${mockConfig.public.apiBase}/deposits/user`,
        expect.objectContaining({
          headers: { Authorization: 'Bearer new-token' },
        })
      )
      expect(result).toBe('ok')
    })
  })

  describe('getUserDeposits', () => {
    it('should call fetchWithAuth with params', async () => {
      getTokenMock.mockReturnValue('token')
      ;($fetch as unknown as vi.Mock).mockResolvedValue([{ id: 1 }])

      const { getUserDeposits } = useDepositHistoryApi()
      await getUserDeposits('pending', 'ETH')

      expect($fetch).toHaveBeenCalledWith(
        `${mockConfig.public.apiBase}/deposits/user`,
        expect.objectContaining({
          params: { status: 'pending', token: 'ETH' },
        })
      )
    })
  })

  describe('getUserWithdrawals', () => {
    it('should call fetchWithAuth with correct URL and params', async () => {
      getTokenMock.mockReturnValue('token')
      ;($fetch as unknown as vi.Mock).mockResolvedValue([{ id: 2 }])

      const { getUserWithdrawals } = useDepositHistoryApi()
      await getUserWithdrawals('completed', 'BTC')

      expect($fetch).toHaveBeenCalledWith(
        `${mockConfig.public.apiBase}/withdrawals/user`,
        expect.objectContaining({
          params: { status: 'completed', token: 'BTC' },
        })
      )
    })
  })

  describe('getDepositById', () => {
    it('should fetch deposit by ID', async () => {
      getTokenMock.mockReturnValue('token')
      ;($fetch as unknown as vi.Mock).mockResolvedValue({ id: 123 })

      const { getDepositById } = useDepositHistoryApi()
      const result = await getDepositById(123)

      expect($fetch).toHaveBeenCalledWith(
        `${mockConfig.public.apiBase}/deposits/123`,
        expect.objectContaining({ headers: { Authorization: 'Bearer token' } })
      )
      expect(result.id).toBe(123)
    })
  })

  describe('getWithdrawalById', () => {
    it('should fetch withdrawal by ID', async () => {
      getTokenMock.mockReturnValue('token')
      ;($fetch as unknown as vi.Mock).mockResolvedValue({ id: 456 })

      const { getWithdrawalById } = useDepositHistoryApi()
      const result = await getWithdrawalById(456)

      expect($fetch).toHaveBeenCalledWith(
        `${mockConfig.public.apiBase}/withdrawals/456`,
        expect.objectContaining({ headers: { Authorization: 'Bearer token' } })
      )
      expect(result.id).toBe(456)
    })
  })
})
