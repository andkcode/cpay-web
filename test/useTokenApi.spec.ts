import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { useTokenApi } from '@/composables/useTokenApi'
import { useAuthApi } from '@/composables/useAuthApi'
import { $fetch } from 'ofetch'

vi.mock('ofetch')

const mockGetToken = vi.fn()

const mockAuthApi = {
  getToken: mockGetToken
}

vi.mock('./useAuthApi', () => ({
  useAuthApi: () => mockAuthApi
}))

vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: {
      apiBase: 'https://api.test'
    }
  }),
  useState: vi.fn((key, init) => {
    const state = { value: init?.() ?? null }
    return state
  })
}))

describe('useTokenApi', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getAllTokens', () => {
    it('should fetch and return tokens when token is available', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      vi.mocked($fetch).mockResolvedValue({ data: [{ id: 1, symbol: 'BTC' }] })
      
      const { getAllTokens } = useTokenApi()
      const result = await getAllTokens()

      expect($fetch).toHaveBeenCalledWith(
        'https://api.test/tokens',
        {}
      )
      expect(result).toEqual([{ id: 1, symbol: 'BTC' }])
    })

    it('should return empty array if JWT token is missing', async () => {
      mockGetToken.mockReturnValue(null)
      
      const { getAllTokens } = useTokenApi()
      const result = await getAllTokens()
      
      expect(result).toEqual([])
    })

    it('should return empty array on fetch error', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      vi.mocked($fetch).mockRejectedValue(new Error('Network error'))
      
      const { getAllTokens } = useTokenApi()
      const result = await getAllTokens()

      expect(result).toEqual([])
    })
  })

  describe('getChainsForToken', () => {
    it('should fetch and return chains for given token symbol', async () => {
      vi.mocked($fetch).mockResolvedValue({ data: [{ id: 1, name: 'Ethereum' }] })

      const { getChainsForToken } = useTokenApi()
      const result = await getChainsForToken('ETH')

      expect($fetch).toHaveBeenCalledWith(
        'https://api.test/tokens/ETH/chains',
        {
          method: 'GET',
          headers: { Accept: 'application/json' }
        }
      )
      expect(result).toEqual([{ id: 1, name: 'Ethereum' }])
    })

    it('should return empty array on fetch error', async () => {
      vi.mocked($fetch).mockRejectedValue(new Error('Network error'))

      const { getChainsForToken } = useTokenApi()
      const result = await getChainsForToken('ETH')

      expect(result).toEqual([])
    })

    it('should return empty array if response has no data', async () => {
      vi.mocked($fetch).mockResolvedValue({})

      const { getChainsForToken } = useTokenApi()
      const result = await getChainsForToken('ETH')

      expect(result).toEqual([])
    })
  })

  describe('getTokenById', () => {
    it('should fetch and return token by id when token is available', async () => {
      // Setup mocks before creating the API instance
      mockGetToken.mockReturnValue('jwt-token')
      vi.mocked($fetch).mockResolvedValue({ data: { id: 2, symbol: 'ETH' } })
      
      const { getTokenById } = useTokenApi()
      const result = await getTokenById(2)

      expect($fetch).toHaveBeenCalledWith(
        'https://api.test/tokens/2',
        {
          method: 'GET',
          headers: { Accept: 'application/json' }
        }
      )
      expect(result).toEqual({ id: 2, symbol: 'ETH' })
    })

    it('should return null if JWT token is missing', async () => {
      mockGetToken.mockReturnValue(null)
      const { getTokenById } = useTokenApi()
      const result = await getTokenById(3)
      expect(result).toBeNull()
    })

    it('should return null on fetch error', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      vi.mocked($fetch).mockRejectedValue(new Error('API down'))

      const { getTokenById } = useTokenApi()
      const result = await getTokenById(5)

      expect(result).toBeNull()
    })

    it('should return null if response has no data', async () => {
      mockGetToken.mockReturnValue('jwt-token')
      vi.mocked($fetch).mockResolvedValue({})

      const { getTokenById } = useTokenApi()
      const result = await getTokenById(10)

      expect(result).toBeNull()
    })
  })
})