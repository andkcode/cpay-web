import { mount, flushPromises } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'

let getBalances = vi.fn()
let getAllTokens = vi.fn()
// --- Global mocks ---
let mockRouterPush = vi.fn()

vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: { apiBase: 'https://api.test', botSecret: 'secret' },
  }),
  useState: (key: string, init: () => any) => ({ value: init() }),
}))

vi.mock('vue-router', async () => {
  const actual: any = await vi.importActual('vue-router')
  return {
    ...actual,
    useRouter: () => ({ push: mockRouterPush }),
  }
})

vi.mock('@/composables/useBalanceApi', () => ({
  useBalanceApi: () => ({ getBalances }),
}))

vi.mock('@/composables/useTokenApi', () => ({
  useTokenApi: () => ({ getAllTokens }),
}))

import WithdrawCrypto from '@/pages/withdraw/index.vue'

describe('WithdrawCrypto.vue', () => {
  beforeEach(() => {
    mockRouterPush = vi.fn()

    getBalances = vi.fn().mockResolvedValue({
      data: { available: { BTC: 1.23, ETH: 2.34 } },
    })

    getAllTokens = vi.fn().mockResolvedValue([
      {
        symbol: 'BTC',
        name: 'Bitcoin',
        price: 30000,
        imageDataUrl: 'btc.png',
      },
      {
        symbol: 'ETH',
        name: 'Ethereum',
        price: 2000,
        imageDataUrl: 'eth.png',
      },
    ])
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should render title correctly', async () => {
    const wrapper = mount(WithdrawCrypto)
    await flushPromises()
    expect(wrapper.find('h2').text()).toBe('WITHDRAW CRYPTOCURRENCY')
  })

  it('should show loading state before data is loaded', () => {
    const wrapper = mount(WithdrawCrypto)
    expect(wrapper.text()).toContain('Loading details...')
  })

  it('should render tokens after API resolves', async () => {
    getBalances.mockResolvedValue({
      data: { available: { BTC: 1.23, ETH: 2.34 } },
    })
    getAllTokens.mockResolvedValue([
      { symbol: 'BTC', name: 'Bitcoin', price: 30000, imageDataUrl: 'btc.png' },
      { symbol: 'ETH', name: 'Ethereum', price: 2000, imageDataUrl: 'eth.png' },
    ])

    const wrapper = mount(WithdrawCrypto)
    await flushPromises()

    const allTexts = wrapper.findAll('p.font-semibold').map((el) => el.text())
    const symbols = allTexts.filter((t) => /^[A-Z]+$/.test(t))
    expect(symbols).toContain('BTC')
    expect(symbols).toContain('ETH')
    expect(symbols.length).toBe(2)
  })

  it('should filter tokens by search input', async () => {
    const wrapper = mount(WithdrawCrypto)
    await flushPromises()

    const input = wrapper.find('input')
    await input.setValue('eth')
    await nextTick()

    const tokens = wrapper.findAll('section > div.flex.items-center')
    console.log(tokens)
    expect(tokens.length).toBe(2)
    expect(tokens[1].text()).toContain('ETH')
  })

  it('should navigate to withdraw chain page when token clicked', async () => {
    const wrapper = mount(WithdrawCrypto)
    await flushPromises()

    const btcRow = wrapper.findAll('section > div.flex.items-center')[1]
    await btcRow.trigger('click')

    expect(mockRouterPush).toHaveBeenCalledWith({
      path: '/withdraw/chain',
      query: { token: 'BTC' },
    })
  })

  it('should update placeholder on focus and blur', async () => {
    const wrapper = mount(WithdrawCrypto)
    await flushPromises()

    const input = wrapper.find('input')
    expect(input.attributes('placeholder')).toBe('Search coin')

    await input.trigger('focus')
    expect(input.attributes('placeholder')).toBe('')

    await input.trigger('blur')
    expect(input.attributes('placeholder')).toBe('Search coin')
  })

  it('should format token balances correctly', async () => {
    const wrapper = mount(WithdrawCrypto)
    await flushPromises()

    const btcRow = wrapper.findAll('section > div.flex.items-center')[1]
    expect(btcRow.text()).toContain('1.23 BTC')
    expect(btcRow.text()).toContain('$36,900.00')
  })

  it('should handle duplicate tokens by keeping unique ones', async () => {
    getAllTokens.mockResolvedValueOnce([
      { symbol: 'BTC', name: 'Bitcoin', price: 30000, imageDataUrl: 'btc.png' },
      {
        symbol: 'BTC',
        name: 'Bitcoin Duplicate',
        price: 31000,
        imageDataUrl: 'btc2.png',
      },
    ])
    const wrapper = mount(WithdrawCrypto)
    await flushPromises()

    const symbols = wrapper.findAll('p.font-semibold').map((el) => el.text())
    expect(symbols).toContain('BTC')
    expect(symbols.length).toBe(2)
  })

  it('should call Telegram WebApp methods if available', async () => {
    ;(window as any).Telegram = {
      WebApp: {
        ready: vi.fn(),
        expand: vi.fn(),
        BackButton: {
          show: vi.fn(),
          onClick: (cb: () => void) => cb(),
        },
      },
    }
    const wrapper = mount(WithdrawCrypto)
    await flushPromises()

    expect(window.Telegram.WebApp.ready).toHaveBeenCalled()
    expect(window.Telegram.WebApp.expand).toHaveBeenCalled()
    expect(mockRouterPush).toHaveBeenCalledWith('/')
  })
})
