// tests/composables/useWithdrawalApi.spec.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useWithdrawalApi } from '@/composables/useWithdrawalApi'
import { $fetch } from 'ofetch'

// Mocks
vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: { apiBase: 'https://api.test' },
  }),
}))

const mockGetToken = vi.fn()
const mockIssueSecureJwt = vi.fn()

vi.mock('@/composables/useAuthApi', () => ({
  useAuthApi: () => ({
    getToken: mockGetToken,
    issueSecureJwt: mockIssueSecureJwt,
  }),
}))

vi.mock('ofetch', () => ({
  $fetch: vi.fn(),
}))

describe('useWithdrawalApi', () => {
  const { getAllTokens, getChainsForToken, createWithdrawal, withdrawToken } =
    useWithdrawalApi()

  const fetchMock = $fetch as unknown as vi.Mock

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  describe('getAllTokens', () => {
    it('should fetch all tokens successfully when token present', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock.mockResolvedValue({ status: 'success', data: [] })

      const result = await getAllTokens()

      expect(fetchMock).toHaveBeenCalledWith('https://api.test/balance', {
        method: 'GET',
        headers: { Authorization: 'Bearer jwt-token' },
      })
      expect(result.status).toBe('success')
      expect(result.data).toEqual([])
    })

    it('should call issueSecureJwt and use new bearer when no token present', async () => {
      mockGetToken.mockReturnValue(null)
      mockIssueSecureJwt.mockResolvedValue({ bearer: 'new-token' })
      fetchMock.mockResolvedValue({ status: 'success' })

      const result = await getAllTokens()

      expect(mockIssueSecureJwt).toHaveBeenCalled()
      expect(fetchMock).toHaveBeenCalledWith('https://api.test/balance', {
        method: 'GET',
        headers: { Authorization: 'Bearer new-token' },
      })
      expect(result.status).toBe('success')
    })

    it('should return error object when fetch rejects', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock.mockRejectedValue(new Error('Network failed'))

      const result = await getAllTokens()

      expect(result).toEqual({
        status: 'error',
        message: 'Network failed',
      })
    })

    it('should return error if issueSecureJwt rejects', async () => {
      mockGetToken.mockReturnValue(null)
      mockIssueSecureJwt.mockRejectedValue(
        new Error('No Telegram user detected')
      )

      const result = await getAllTokens()

      expect(mockIssueSecureJwt).toHaveBeenCalled()
      expect(fetchMock).not.toHaveBeenCalled()
      expect(result).toEqual({
        status: 'error',
        message: 'No Telegram user detected',
      })
    })
  })

  describe('getChainsForToken', () => {
    it('should fetch chains successfully', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock.mockResolvedValue({
        status: 'success',
        data: [{ name: 'ETH' }],
      })

      const result = await getChainsForToken('ETH')

      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.test/tokens/ETH/chains',
        {
          method: 'GET',
          headers: { Authorization: 'Bearer jwt-token' },
        }
      )
      expect(result.status).toBe('success')
      expect(result.data).toEqual([{ name: 'ETH' }])
    })

    it('should return error on fetch rejection', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock.mockRejectedValue(new Error('Server error'))

      const result = await getChainsForToken('BTC')

      expect(result).toEqual({
        status: 'error',
        message: 'Server error',
      })
    })

    it('should return error when response has unexpected shape', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock.mockResolvedValue({ status: 'success', foo: 'bar' })

      const result = await getChainsForToken('XRP')

      expect(result).toEqual({
        status: 'error',
        message: 'No chains found for token',
      })
    })
  })

  describe('createWithdrawal', () => {
    it('should create withdrawal successfully with correct payload', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock.mockResolvedValue({ status: 'success', id: '123' })

      const result = await createWithdrawal('ETH', 'Ethereum', '10', '0x123')

      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.test/withdrawals/create',
        {
          method: 'POST',
          headers: { Authorization: 'Bearer jwt-token' },
          body: {
            tokenSymbol: 'ETH',
            chainName: 'Ethereum',
            amount: '10',
            toAddress: '0x123',
          },
        }
      )
      expect(result.status).toBe('success')
      expect(result.id).toBe('123')
    })

    it('should return error on create fetch rejection', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock.mockRejectedValue(new Error('Withdrawal failed'))

      const result = await createWithdrawal('BTC', 'Bitcoin', '1', 'addr')

      expect(result).toEqual({
        status: 'error',
        message: 'Withdrawal failed',
      })
    })

    it('should call issueSecureJwt if getToken returns null and then proceed', async () => {
      mockGetToken.mockReturnValue(null)
      mockIssueSecureJwt.mockResolvedValue({ bearer: 'issued-token' })
      fetchMock.mockResolvedValue({ status: 'success', id: '999' })

      const result = await createWithdrawal('USDT', 'Tron', '5', 'TRON_ADDR')

      expect(mockIssueSecureJwt).toHaveBeenCalled()
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.test/withdrawals/create',
        {
          method: 'POST',
          headers: { Authorization: 'Bearer issued-token' },
          body: {
            tokenSymbol: 'USDT',
            chainName: 'Tron',
            amount: '5',
            toAddress: 'TRON_ADDR',
          },
        }
      )
      expect(result.status).toBe('success')
      expect(result.id).toBe('999')
    })
  })

  describe('withdrawToken', () => {
    it('should withdraw using chain name when available', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock
        .mockResolvedValueOnce({
          status: 'success',
          data: [{ name: 'Ethereum' }],
        })
        .mockResolvedValueOnce({ status: 'success', txId: 'tx123' })

      const result = await withdrawToken('ETH', '5', '0x123')

      expect(fetchMock).toHaveBeenCalledTimes(2)
      expect(fetchMock.mock.calls[0][0]).toBe(
        'https://api.test/tokens/ETH/chains'
      )

      // проверим, что во втором вызове ушло именно chainName
      const secondCall = fetchMock.mock.calls[1][1] as any
      expect(secondCall.body.chainName).toBe('Ethereum')

      expect(result).toEqual({ status: 'success', txId: 'tx123' })
    })

    it('should fallback to chain symbol when name missing', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock
        .mockResolvedValueOnce({ status: 'success', data: [{ symbol: 'BSC' }] })
        .mockResolvedValueOnce({ status: 'success', txId: 'tx456' })

      const result = await withdrawToken('BNB', '1', '0xabc')

      const secondCall = fetchMock.mock.calls[1][1] as any
      expect(secondCall.body.chainName).toBe('BSC')
      expect(result).toEqual({ status: 'success', txId: 'tx456' })
    })

    it('should return error when no chains found (empty array)', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock.mockResolvedValueOnce({ status: 'success', data: [] })

      const result = await withdrawToken('ERR', '100', 'addr')

      expect(result).toEqual({
        status: 'error',
        message: 'No chains found for token',
      })
    })

    it('should return error when chain fetch rejects (network issue)', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock.mockRejectedValueOnce(new Error('Network issue'))

      const result = await withdrawToken('ERR', '1', 'addr')

      expect(result).toEqual({
        status: 'error',
        message: 'No chains found for token',
      })
    })

    it('should return error when chain fetch returns non-success status', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock.mockResolvedValueOnce({ status: 'error', message: 'API down' })

      const result = await withdrawToken('SOL', '50', 'addr')

      expect(result).toEqual({
        status: 'error',
        message: 'No chains found for token',
      })
    })

    it('should return error if withdraw (second call) fails', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock
        .mockResolvedValueOnce({
          status: 'success',
          data: [{ name: 'ChainA' }],
        })
        .mockRejectedValueOnce(new Error('Withdraw endpoint crashed'))

      const result = await withdrawToken('TKN', '2', 'addr')

      expect(fetchMock).toHaveBeenCalledTimes(2)
      expect(result).toEqual({
        status: 'error',
        message: 'Withdraw endpoint crashed',
      })
    })

    it('prefers name over symbol if both present in chain object', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      fetchMock
        .mockResolvedValueOnce({
          status: 'success',
          data: [{ name: 'PreferredName', symbol: 'PREF' }],
        })
        .mockResolvedValueOnce({ status: 'success', txId: 'tx-pref' })

      const result = await withdrawToken('PRF', '3', 'addr')

      const secondCallArgs = fetchMock.mock.calls[1][1] as any
      expect(secondCallArgs.body.chainName).toBe('PreferredName')
      expect(result).toEqual({ status: 'success', txId: 'tx-pref' })
    })
  })
})
