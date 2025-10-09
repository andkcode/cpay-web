// test/useInvoiceApi.spec.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useInvoiceApi } from '@/composables/useInvoiceApi'
import { useAuthApi } from '@/composables/useAuthApi'
import { useRuntimeConfig } from '#app'
import type { InvoiceRequest, InvoiceResponse } from '~/types/invoice'

vi.mock('#app', () => ({
  useRuntimeConfig: vi.fn(),
}))

vi.mock('@/composables/useAuthApi', () => ({
  useAuthApi: vi.fn(),
}))

describe('useInvoiceApi', () => {
  const mockConfig = { public: { apiBase: 'https://api.test' } }
  const getTokenMock = vi.fn()
  const issueSecureJwtMock = vi.fn()
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
    ;(useRuntimeConfig as any).mockReturnValue(mockConfig)
    ;(useAuthApi as any).mockReturnValue({
      getToken: getTokenMock,
      issueSecureJwt: issueSecureJwtMock,
    })
    ;(global as any).$fetch = fetchMock
  })

  const setup = () => useInvoiceApi()

  it('should call getToken and use existing token if available', async () => {
    getTokenMock.mockReturnValue('existing-token')
    fetchMock.mockResolvedValue({ success: true })

    const { createInvoice } = setup()
    const payload: InvoiceRequest = { amount: 100 } as any
    await createInvoice(payload)

    expect(getTokenMock).toHaveBeenCalled()
    expect(issueSecureJwtMock).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/invoices/create`,
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'Bearer existing-token' },
        body: payload,
      })
    )
  })

  it('should issue a new token if getToken returns undefined', async () => {
    getTokenMock.mockReturnValue(undefined)
    issueSecureJwtMock.mockResolvedValue({ bearer: 'new-token' })
    fetchMock.mockResolvedValue({ success: true })

    const { activateInvoice } = setup()
    await activateInvoice('abc123')

    expect(issueSecureJwtMock).toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/invoices/activate?publicId=abc123`,
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'Bearer new-token' },
      })
    )
  })

  it('should call cancelInvoice correctly', async () => {
    getTokenMock.mockReturnValue('token')
    fetchMock.mockResolvedValue({ status: 'cancelled' })

    const { cancelInvoice } = setup()
    const res = await cancelInvoice('id123')

    expect(res).toEqual({ status: 'cancelled' })
    expect(fetchMock).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/invoices/cancel?publicId=id123`,
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'Bearer token' },
      })
    )
  })

  it('should get invoice by id', async () => {
    getTokenMock.mockReturnValue('token')
    const response: InvoiceResponse = { id: 'id1', amount: 50 } as any
    fetchMock.mockResolvedValue(response)

    const { getInvoiceById } = setup()
    const res = await getInvoiceById('id1')

    expect(res).toEqual(response)
    expect(fetchMock).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/invoices/id1`,
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: 'Bearer token' },
      })
    )
  })

  it('should get invoices by status', async () => {
    getTokenMock.mockReturnValue('token')
    const response: InvoiceResponse[] = [{ id: '1' }, { id: '2' }] as any
    fetchMock.mockResolvedValue(response)

    const { getInvoicesByStatus } = setup()
    const res = await getInvoicesByStatus('pending')

    expect(res).toEqual(response)
    expect(fetchMock).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/invoices/status?status=pending`,
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: 'Bearer token' },
      })
    )
  })

  it('should get user invoices', async () => {
    getTokenMock.mockReturnValue('token')
    const response: InvoiceResponse[] = [{ id: 'user1' }] as any
    fetchMock.mockResolvedValue(response)

    const { getUserInvoices } = setup()
    const res = await getUserInvoices()

    expect(res).toEqual(response)
    expect(fetchMock).toHaveBeenCalledWith(
      `${mockConfig.public.apiBase}/invoices/user`,
      expect.objectContaining({
        method: 'GET',
        headers: { Authorization: 'Bearer token' },
      })
    )
  })
})
