import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { useCheckApi } from '@/composables/useCheckApi'
import { useAuthApi } from '@/composables/useAuthApi'
import { useRuntimeConfig } from '#app'
import type { CheckRequest, CheckResponse } from '~/types/invoice'

vi.mock('#app', () => ({
  useRuntimeConfig: vi.fn(),
}))

vi.mock('@/composables/useAuthApi', () => ({
  useAuthApi: vi.fn(),
}))

vi.mock('ofetch', () => ({
  $fetch: vi.fn(),
}))

describe('useCheckApi', () => {
  let api: ReturnType<typeof useCheckApi>
  let getTokenMock: ReturnType<typeof vi.fn>
  let issueSecureJwtMock: ReturnType<typeof vi.fn>
  let fetchMock: typeof $fetch
  const configMock = { public: { apiBase: 'https://api.test' } }

  beforeEach(() => {
    ;(useRuntimeConfig as any).mockReturnValue(configMock)
    getTokenMock = vi.fn()
    issueSecureJwtMock = vi.fn()
    ;(useAuthApi as any).mockReturnValue({
      getToken: getTokenMock,
      issueSecureJwt: issueSecureJwtMock,
    })
    fetchMock = vi.fn()
    global.$fetch = fetchMock as any
    api = useCheckApi()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('authentication', () => {
    it('should use token from getToken when available', async () => {
      getTokenMock.mockReturnValue('token123')
      const response: CheckResponse = { id: '1' } as any
      fetchMock.mockResolvedValue(response)

      await api.getUserChecks()

      expect(fetchMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: { Authorization: 'Bearer token123' },
        })
      )
      expect(issueSecureJwtMock).not.toHaveBeenCalled()
    })

    it('should call issueSecureJwt if no token from getToken', async () => {
      getTokenMock.mockReturnValue(undefined)
      issueSecureJwtMock.mockResolvedValue({ bearer: 'newToken' })
      const response: CheckResponse = { id: '1' } as any
      fetchMock.mockResolvedValue(response)

      await api.getUserChecks()

      expect(fetchMock).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: { Authorization: 'Bearer newToken' },
        })
      )
      expect(issueSecureJwtMock).toHaveBeenCalled()
    })
  })

  describe('createCheck', () => {
    it('should call $fetch with correct URL, method, body and headers', async () => {
      getTokenMock.mockReturnValue('token123')
      const payload: CheckRequest = { amount: 100 } as any
      const response: CheckResponse = { id: '1' } as any
      fetchMock.mockResolvedValue(response)

      const result = await api.createCheck(payload)

      expect(fetchMock).toHaveBeenCalledWith(
        `${configMock.public.apiBase}/checks/create`,
        {
          method: 'POST',
          body: payload,
          headers: { Authorization: 'Bearer token123' },
        }
      )
      expect(result).toEqual(response)
    })
  })

  describe('activateCheck', () => {
    it('should call $fetch with correct URL and headers', async () => {
      getTokenMock.mockReturnValue('token123')
      const response: CheckResponse = { id: '1' } as any
      fetchMock.mockResolvedValue(response)

      const result = await api.activateCheck('abc123')

      expect(fetchMock).toHaveBeenCalledWith(
        `${configMock.public.apiBase}/checks/activate?publicId=abc123`,
        { method: 'POST', headers: { Authorization: 'Bearer token123' } }
      )
      expect(result).toEqual(response)
    })
  })

  describe('cancelCheck', () => {
    it('should call $fetch with correct URL and headers', async () => {
      getTokenMock.mockReturnValue('token123')
      const response: CheckResponse = { id: '1' } as any
      fetchMock.mockResolvedValue(response)

      const result = await api.cancelCheck('abc123')

      expect(fetchMock).toHaveBeenCalledWith(
        `${configMock.public.apiBase}/checks/cancel?publicId=abc123`,
        { method: 'POST', headers: { Authorization: 'Bearer token123' } }
      )
      expect(result).toEqual(response)
    })
  })

  describe('getCheckById', () => {
    it('should call $fetch with correct URL and headers', async () => {
      getTokenMock.mockReturnValue('token123')
      const response: CheckResponse = { id: '1' } as any
      fetchMock.mockResolvedValue(response)

      const result = await api.getCheckById('abc123')

      expect(fetchMock).toHaveBeenCalledWith(
        `${configMock.public.apiBase}/checks/abc123`,
        { method: 'GET', headers: { Authorization: 'Bearer token123' } }
      )
      expect(result).toEqual(response)
    })
  })

  describe('getChecksByStatus', () => {
    it('should call $fetch with correct URL and headers', async () => {
      getTokenMock.mockReturnValue('token123')
      const response: CheckResponse[] = [{ id: '1' }] as any
      fetchMock.mockResolvedValue(response)

      const result = await api.getChecksByStatus('pending')

      expect(fetchMock).toHaveBeenCalledWith(
        `${configMock.public.apiBase}/checks/status?status=pending`,
        { method: 'GET', headers: { Authorization: 'Bearer token123' } }
      )
      expect(result).toEqual(response)
    })
  })

  describe('getUserChecks', () => {
    it('should call $fetch with correct URL and headers', async () => {
      getTokenMock.mockReturnValue('token123')
      const response: CheckResponse[] = [{ id: '1' }] as any
      fetchMock.mockResolvedValue(response)

      const result = await api.getUserChecks()

      expect(fetchMock).toHaveBeenCalledWith(
        `${configMock.public.apiBase}/checks/user`,
        { method: 'GET', headers: { Authorization: 'Bearer token123' } }
      )
      expect(result).toEqual(response)
    })
  })
})
