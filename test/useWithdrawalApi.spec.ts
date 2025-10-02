// tests/composables/useWithdrawalApi.spec.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useWithdrawalApi } from '@/composables/useWithdrawalApi'
import { $fetch } from 'ofetch'

vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: {
      apiBase: 'https://api.example.com',
    },
  }),
}))

vi.mock('@/composables/useAuthApi', () => ({
  useAuthApi: () => ({
    getToken: vi.fn(),
    issueSecureJwt: vi.fn(),
  }),
}))

vi.mock('ofetch', () => ({
  $fetch: vi.fn(),
}))

describe('useWithdrawalApi', () => {
  let api: ReturnType<typeof useWithdrawalApi>
  let getToken: ReturnType<typeof vi.fn>
  let issueSecureJwt: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.clearAllMocks()
    const { useAuthApi } = require('../composables/useAuthApi')
    getToken = useAuthApi().getToken
    issueSecureJwt = useAuthApi().issueSecureJwt
    api = useWithdrawalApi()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('getAllTokens', () => {
    it('should fetch tokens with existing token', async () => {
      getToken.mockReturnValue('token123')
      ;($fetch as any).mockResolvedValueOnce({ status: 'success', data: [] })

      const res = await api.getAllTokens()

      expect($fetch).toHaveBeenCalledWith(
        'https://api.example.com/balance',
        expect.objectContaining({
          method: 'GET',
          headers: { Authorization: 'Bearer token123' },
        })
      )
      expect(res).toEqual({ status: 'success', data: [] })
    })

    it('should issue new token if none exists', async () => {
      getToken.mockReturnValue(null)
      issueSecureJwt.mockResolvedValue({ bearer: 'newtoken' })
      ;($fetch as any).mockResolvedValueOnce({ status: 'success' })

      const res = await api.getAllTokens()

      expect(issueSecureJwt).toHaveBeenCalled()
      expect($fetch).toHaveBeenCalledWith(
        'https://api.example.com/balance',
        expect.objectContaining({
          headers: { Authorization: 'Bearer newtoken' },
        })
      )
      expect(res).toEqual({ status: 'success' })
    })

    it('should handle fetch error', async () => {
      getToken.mockReturnValue('token123')
      ;($fetch as any).mockRejectedValueOnce(new Error('Network error'))

      const res = await api.getAllTokens()

      expect(res).toEqual({ status: 'error', message: 'Network error' })
    })
  })

  describe('getChainsForToken', () => {
    it('should fetch chains for token', async () => {
      getToken.mockReturnValue('tkn')
      ;($fetch as any).mockResolvedValueOnce({ status: 'success', data: [{ name: 'ETH' }] })

      const res = await api.getChainsForToken('ETH')

      expect($fetch).toHaveBeenCalledWith(
        'https://api.example.com/tokens/ETH/chains',
        expect.objectContaining({
          method: 'GET',
          headers: { Authorization: 'Bearer tkn' },
        })
      )
      expect(res).toEqual({ status: 'success', data: [{ name: 'ETH' }] })
    })

    it('should handle error response', async () => {
      getToken.mockReturnValue('tkn')
      ;($fetch as any).mockRejectedValueOnce(new Error('API failed'))

      const res = await api.getChainsForToken('BTC')

      expect(res).toEqual({ status: 'error', message: 'API failed' })
    })
  })

  describe('createWithdrawal', () => {
    it('should create withdrawal successfully', async () => {
      getToken.mockReturnValue('tok')
      ;($fetch as any).mockResolvedValueOnce({ status: 'success', id: '123' })

      const res = await api.createWithdrawal('BTC', 'Bitcoin', '1.0', 'addr123')

      expect($fetch).toHaveBeenCalledWith(
        'https://api.example.com/withdrawals/create',
        expect.objectContaining({
          method: 'POST',
          headers: { Authorization: 'Bearer tok' },
          body: {
            tokenSymbol: 'BTC',
            chainName: 'Bitcoin',
            amount: '1.0',
            toAddress: 'addr123',
          },
        })
      )
      expect(res).toEqual({ status: 'success', id: '123' })
    })

    it('should handle withdrawal error', async () => {
      getToken.mockReturnValue('tok')
      ;($fetch as any).mockRejectedValueOnce(new Error('Withdrawal failed'))

      const res = await api.createWithdrawal('ETH', 'Ethereum', '2.0', 'addr456')

      expect(res).toEqual({ status: 'error', message: 'Withdrawal failed' })
    })
  })

  describe('withdrawToken', () => {
    it('should return error if no chains found', async () => {
      vi.spyOn(api, 'getChainsForToken').mockResolvedValue({ status: 'error' })

      const res = await api.withdrawToken('DOGE', '10', 'addrX')

      expect(res).toEqual({ status: 'error', message: 'No chains found for token' })
    })

    it('should use first chain and create withdrawal', async () => {
      vi.spyOn(api, 'getChainsForToken').mockResolvedValue({
        status: 'success',
        data: [{ name: 'Polygon' }],
      })
      vi.spyOn(api, 'createWithdrawal').mockResolvedValue({ status: 'success', txId: 'tx123' })

      const res = await api.withdrawToken('MATIC', '100', 'addrY')

      expect(api.createWithdrawal).toHaveBeenCalledWith('MATIC', 'Polygon', '100', 'addrY')
      expect(res).toEqual({ status: 'success', txId: 'tx123' })
    })

    it('should fallback to symbol if name is missing', async () => {
      vi.spyOn(api, 'getChainsForToken').mockResolvedValue({
        status: 'success',
        data: [{ symbol: 'SOL' }],
      })
      vi.spyOn(api, 'createWithdrawal').mockResolvedValue({ status: 'success', txId: 'tx456' })

      const res = await api.withdrawToken('SOL', '50', 'addrZ')

      expect(api.createWithdrawal).toHaveBeenCalledWith('SOL', 'SOL', '50', 'addrZ')
      expect(res).toEqual({ status: 'success', txId: 'tx456' })
    })
  })
})
