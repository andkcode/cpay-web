// test/useBalanceApi.spec.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useBalanceApi } from '@/composables/useBalanceApi'
import * as authModule from '@/composables/useAuthApi'
import { $fetch } from 'ofetch'

vi.mock('ofetch', () => ({ $fetch: vi.fn() }))

// Mock useRuntimeConfig globally
vi.mock('#app', () => ({
  useRuntimeConfig: vi.fn(),
}))

describe('useBalanceApi', () => {
  let getBalances: () => Promise<any>
  const mockToken = 'mock-token'
  const mockIssuedToken = { bearer: 'issued-token' }
  const mockBalances = { success: true, balances: [100, 200] }
  const mockConfig = { public: { apiBase: 'https://api.example.com' } }

  const refreshTokenIfNeeded = vi.fn()
  const getToken = vi.fn()
  const issueSecureJwt = vi.fn()

  beforeEach(async () => {
    vi.clearAllMocks()

    // Mock useAuthApi
    vi.spyOn(authModule, 'useAuthApi').mockReturnValue({
      getToken,
      refreshTokenIfNeeded,
      issueSecureJwt,
    })

    // Mock useRuntimeConfig
    const { useRuntimeConfig } = await import('#app')
    ;(useRuntimeConfig as any).mockReturnValue(mockConfig)

    const api = useBalanceApi()
    getBalances = api.getBalances
  })

  it('should call refreshTokenIfNeeded before fetching', async () => {
    getToken.mockReturnValue(mockToken)
    ;($fetch as any).mockResolvedValue(mockBalances)

    await getBalances()

    expect(refreshTokenIfNeeded).toHaveBeenCalled()
  })

  it('should use existing token if present', async () => {
    getToken.mockReturnValue(mockToken)
    ;($fetch as any).mockResolvedValue(mockBalances)

    const result = await getBalances()

    expect($fetch).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/balance`,
      {
        headers: { Authorization: `Bearer ${mockToken}` },
      }
    )
    expect(result).toEqual(mockBalances)
    expect(issueSecureJwt).not.toHaveBeenCalled()
  })

  it('should issue a new JWT if no token is present', async () => {
    getToken.mockReturnValue(null)
    issueSecureJwt.mockResolvedValue(mockIssuedToken)
    ;($fetch as any).mockResolvedValue(mockBalances)

    const result = await getBalances()

    expect(issueSecureJwt).toHaveBeenCalled()
    expect($fetch).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/balance`,
      {
        headers: { Authorization: `Bearer ${mockIssuedToken.bearer}` },
      }
    )
    expect(result).toEqual(mockBalances)
  })

  it('should handle $fetch errors gracefully', async () => {
    getToken.mockReturnValue(mockToken)
    ;($fetch as any).mockRejectedValue(new Error('Network Error'))

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await getBalances()

    expect(result).toEqual({
      success: false,
      message: 'Failed to fetch balances',
    })
    expect(consoleSpy).toHaveBeenCalledWith('API fetch error:', 'Network Error')

    consoleSpy.mockRestore()
  })

  it('should handle issued token errors gracefully', async () => {
    getToken.mockReturnValue(null)
    issueSecureJwt.mockRejectedValue(new Error('JWT Error'))

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const result = await getBalances()

    expect(result).toEqual({
      success: false,
      message: 'Failed to fetch balances',
    })
    expect(consoleSpy).toHaveBeenCalledWith('API fetch error:', 'JWT Error')

    consoleSpy.mockRestore()
  })
})
