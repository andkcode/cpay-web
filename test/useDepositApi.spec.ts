import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useFullDepositApi } from '@/composables/useDepositApi'
import { useAuthApi } from '@/composables/useAuthApi'
import { useRuntimeConfig } from '#app'

vi.mock('@/composables/useAuthApi')
vi.mock('#app', () => ({
  useRuntimeConfig: vi.fn(),
}))
vi.stubGlobal('$fetch', vi.fn())

describe('useDepositApi', () => {
  const mockConfig = { public: { apiBase: 'https://api.example.com' } }
  const getTokenMock = vi.fn()
  const issueSecureJwtMock = vi.fn()

  beforeEach(() => {
    ;(useRuntimeConfig as unknown as vi.Mock).mockReturnValue(mockConfig)
    ;(useAuthApi as unknown as vi.Mock).mockReturnValue({
      getToken: getTokenMock,
      issueSecureJwt: issueSecureJwtMock,
    })
    getTokenMock.mockReset()
    issueSecureJwtMock.mockReset()
    vi.stubGlobal('$fetch', vi.fn())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should fetch all tokens with auth header', async () => {
    getTokenMock.mockReturnValue('abc123')
    ;($fetch as unknown as vi.Mock).mockResolvedValue(['token1', 'token2'])

    const { getAllTokens } = useFullDepositApi()
    const tokens = await getAllTokens()

    expect($fetch).toHaveBeenCalledWith(`${mockConfig.public.apiBase}/tokens`, {
      method: 'GET',
      headers: { Authorization: 'Bearer abc123' },
    })
    expect(tokens).toEqual(['token1', 'token2'])
  })

  it('should call issueSecureJwt if no token exists', async () => {
    getTokenMock.mockReturnValue(undefined)
    issueSecureJwtMock.mockResolvedValue({ bearer: 'newToken' })
    ;($fetch as unknown as vi.Mock).mockResolvedValue(['token'])

    const { getAllTokens } = useFullDepositApi()
    await getAllTokens()

    expect(issueSecureJwtMock).toHaveBeenCalled()
    expect($fetch).toHaveBeenCalledWith(`${mockConfig.public.apiBase}/tokens`, {
      method: 'GET',
      headers: { Authorization: 'Bearer newToken' },
    })
  })

  it('should fetch chains for a token symbol', async () => {
    getTokenMock.mockReturnValue('abc')
    ;($fetch as unknown as vi.Mock).mockResolvedValue(['chain1', 'chain2'])

    const { getChainsForToken } = useFullDepositApi()
    const chains = await getChainsForToken('ETH')

    expect($fetch).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/tokens/ETH/chains`,
      {
        method: 'GET',
        headers: { Authorization: 'Bearer abc' },
      }
    )
    expect(chains).toEqual(['chain1', 'chain2'])
  })

  it('should fetch deposit address with chainName', async () => {
    getTokenMock.mockReturnValue('abc')
    ;($fetch as unknown as vi.Mock).mockResolvedValue({
      status: 'success',
      data: '0x123',
    })

    const { getDepositAddress } = useFullDepositApi()
    const address = await getDepositAddress('ethereum')

    expect($fetch).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/deposits/address`,
      {
        method: 'GET',
        headers: { Authorization: 'Bearer abc' },
        params: { chainName: 'ethereum' },
      }
    )
    expect(address).toEqual({ status: 'success', data: '0x123' })
  })

  it('should return QR code data URL if blob.data exists', async () => {
    getTokenMock.mockReturnValue('abc')
    ;($fetch as unknown as vi.Mock).mockResolvedValue({ data: 'base64data' })

    const { getDepositQr } = useFullDepositApi()
    const qr = await getDepositQr('ethereum', 'ETH', '0x123')

    expect($fetch).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/deposits/qr`,
      {
        method: 'GET',
        headers: { Authorization: 'Bearer abc' },
        params: { chainName: 'ethereum', tokenSymbol: 'ETH', address: '0x123' },
      }
    )
    expect(qr).toBe('data:image/png;base64,base64data')
  })

  it('should return null if QR blob has no data', async () => {
    getTokenMock.mockReturnValue('abc')
    ;($fetch as unknown as vi.Mock).mockResolvedValue({})

    const { getDepositQr } = useFullDepositApi()
    const qr = await getDepositQr('ethereum', 'ETH', '0x123')

    expect(qr).toBeNull()
  })

  it('should get deposit with QR successfully', async () => {
    getTokenMock.mockReturnValue('abc')

    // First call: getDepositAddress
    // Second call: getDepositQr
    ;($fetch as unknown as vi.Mock)
      .mockResolvedValueOnce({ status: 'success', data: '0xabc' })
      .mockResolvedValueOnce({ data: 'qrcode' })

    const { getDepositWithQr } = useFullDepositApi()
    const result = await getDepositWithQr('ethereum', 'ETH')

    expect(result).toEqual({
      status: 'success',
      data: { address: '0xabc', qrDataUrl: 'data:image/png;base64,qrcode' },
    })
  })

  it('should return error if deposit address response is error', async () => {
    getTokenMock.mockReturnValue('abc')
    ;($fetch as unknown as vi.Mock).mockResolvedValue({
      status: 'error',
      message: 'fail',
    })

    const { getDepositWithQr } = useFullDepositApi()
    const result = await getDepositWithQr('ethereum', 'ETH')

    expect(result).toEqual({ status: 'error', message: 'fail' })
  })
})
