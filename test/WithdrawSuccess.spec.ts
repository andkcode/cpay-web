// test/WithdrawConfirm.spec.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import WithdrawConfirm from '@/pages/withdraw/success.vue'
import Spinner from '@/components/Spinner.vue'
import { useRoute, useRouter } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'

vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: { apiBase: 'https://api.test', botSecret: 'secret' },
  }),
  useState: (key: string, init: () => any) => ({ value: init() }),
}))

vi.mock('vue-router', () => ({
  useRoute: vi.fn(),
  useRouter: vi.fn(),
}))


vi.mock('@/composables/useTokenApi', () => ({
  useTokenApi: vi.fn(),
}))

describe('WithdrawConfirm.vue', () => {
  let getAllTokensMock: any
  let getChainsForTokenMock: any
  let pushMock: any
  let routeQuery: any

  beforeEach(() => {
    getAllTokensMock = vi.fn()
    getChainsForTokenMock = vi.fn()
    ;(useTokenApi as any).mockReturnValue({
      getAllTokens: getAllTokensMock,
      getChainsForToken: getChainsForTokenMock,
    })

    pushMock = vi.fn()
    ;(useRouter as any).mockReturnValue({ push: pushMock })

    routeQuery = {}
    ;(useRoute as any).mockReturnValue({ query: routeQuery })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders loading state initially', async () => {
    routeQuery.withdrawalData = undefined
    const wrapper = mount(WithdrawConfirm)
    expect(wrapper.findComponent(Spinner).exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading withdrawal details...')
  })

  it('renders error if withdrawalData is missing', async () => {
    routeQuery.withdrawalData = undefined
    const wrapper = mount(WithdrawConfirm)
    await flushPromises()
    expect(wrapper.text()).toContain('Withdrawal data not found')
  })

  it('renders withdrawal info correctly on success', async () => {
    const withdrawalData = {
      token: 'ABC',
      chain: 'ARB',
      amount: 100,
      destinationAddress: '0x1234567890abcdef',
      txHash: '0xabcdef1234567890',
      createdAt: '2025-10-03T12:00:00Z',
    }
    routeQuery.withdrawalData = JSON.stringify(withdrawalData)

    getAllTokensMock.mockResolvedValue([
      { symbol: 'ABC', price: 2, imageDataUrl: '/abc.png' },
    ])

    const wrapper = mount(WithdrawConfirm)
    await flushPromises()

    expect(wrapper.find('img').attributes('src')).toBe('/abc.png')
    expect(wrapper.text()).toContain('100 ABC')
    expect(wrapper.text()).toContain('$200')
    expect(wrapper.text()).toContain('Coins via ARB will be sent to 0x1234...cdef shortly.')
  })

  it('uses default image if token not found', async () => {
    const withdrawalData = {
      token: 'XYZ',
      chain: 'ARB',
      amount: 50,
      destinationAddress: '0xabcdef123456',
      txHash: '0x123456abcdef',
      createdAt: '2025-10-03T12:00:00Z',
    }
    routeQuery.withdrawalData = JSON.stringify(withdrawalData)
    getAllTokensMock.mockResolvedValue([{ symbol: 'ABC', price: 1 }])

    const wrapper = mount(WithdrawConfirm)
    await flushPromises()

    expect(wrapper.find('img').attributes('src')).toBe('/default-token.png')
  })

  it('calls router.push when clicking "Open Wallet" button', async () => {
    const withdrawalData = {
      token: 'ABC',
      chain: 'ARB',
      amount: 100,
      destinationAddress: '0x1234567890abcdef',
      txHash: '0xabcdef1234567890',
      createdAt: '2025-10-03T12:00:00Z',
    }
    routeQuery.withdrawalData = JSON.stringify(withdrawalData)
    getAllTokensMock.mockResolvedValue([{ symbol: 'ABC', price: 1 }])

    const wrapper = mount(WithdrawConfirm)
    await flushPromises()
    await wrapper.find('button').trigger('click')
    expect(pushMock).toHaveBeenCalledWith('/')
  })

  it('formats txHash correctly', async () => {
    const withdrawalData = {
      token: 'ABC',
      chain: 'ARB',
      amount: 10,
      destinationAddress: '0xabcdef1234567890',
      txHash: '0xabcdef1234567890',
      createdAt: '2025-10-03T12:00:00Z',
    }
    routeQuery.withdrawalData = JSON.stringify(withdrawalData)
    getAllTokensMock.mockResolvedValue([{ symbol: 'ABC', price: 1 }])

    const wrapper = mount(WithdrawConfirm)
    await flushPromises()
    expect(wrapper.text()).toContain('0xabcd...7890')
  })

  it('plays success sound and handles autoplay block', async () => {
    const mockPlay = vi.fn().mockRejectedValue(new Error('Autoplay blocked'))
    global.Audio = vi.fn(() => ({ play: mockPlay, currentTime: 0 } as any))

    const withdrawalData = {
      token: 'ABC',
      chain: 'ARB',
      amount: 10,
      destinationAddress: '0xabcdef1234567890',
      txHash: '0xabcdef1234567890',
      createdAt: '2025-10-03T12:00:00Z',
    }
    routeQuery.withdrawalData = JSON.stringify(withdrawalData)
    getAllTokensMock.mockResolvedValue([{ symbol: 'ABC', price: 1 }])

    mount(WithdrawConfirm)
    await flushPromises()

    expect(mockPlay).toHaveBeenCalled()
  })

    it('plays success sound on animation end', async () => {
    const playMock = vi.fn().mockResolvedValue(undefined)
    global.Audio = vi.fn(() => ({ play: playMock, currentTime: 0 } as any))

    const withdrawalData = {
        token: 'ABC',
        chain: 'ARB',
        amount: 10,
        destinationAddress: '0xabcdef1234567890',
        txHash: '0xabcdef1234567890',
        createdAt: '2025-10-03T12:00:00Z',
    }
    routeQuery.withdrawalData = JSON.stringify(withdrawalData)
    getAllTokensMock.mockResolvedValue([{ symbol: 'ABC', price: 1 }])

    const wrapper = mount(WithdrawConfirm)
    await flushPromises()

    const iconDiv = wrapper.find('.animate-success')
    expect(iconDiv.exists()).toBe(true)

    await iconDiv.trigger('animationend')

    expect(playMock).toHaveBeenCalled()
    })

})
