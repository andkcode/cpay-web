import { mount } from '@vue/test-utils'
import { describe, it, vi, beforeEach, expect } from 'vitest'
import NotEnoughToken from '@/pages/withdraw/not-enough-balance.vue'
import { useRoute } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceApi } from '@/composables/useBalanceApi'

vi.mock('vue-router', () => ({
  useRoute: vi.fn(),
}))

vi.mock('@/composables/useTokenApi', () => ({
  useTokenApi: vi.fn(),
}))

vi.mock('@/composables/useBalanceApi', () => ({
  useBalanceApi: vi.fn(),
}))

describe('NotEnoughToken.vue', () => {
  const getAllTokensMock = vi.fn()
  const getChainsForTokenMock = vi.fn()
  const getBalancesMock = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
    ;(useRoute as any).mockReturnValue({
      query: {
        token: 'ABC',
        chain: 'eth',
      },
    })
    ;(useTokenApi as any).mockReturnValue({
      getAllTokens: getAllTokensMock,
      getChainsForToken: getChainsForTokenMock,
    })
    ;(useBalanceApi as any).mockReturnValue({
      getBalances: getBalancesMock,
    })
  })

  it('renders token info correctly when API returns success', async () => {
    getAllTokensMock.mockResolvedValue([
      {
        symbol: 'ABC',
        imageDataUrl: 'abc.png',
        withdrawalFee: 1,
        minWithdrawal: 10,
      },
    ])
    getChainsForTokenMock.mockResolvedValue([
      { name: 'eth', fullName: 'Ethereum' },
    ])
    getBalancesMock.mockResolvedValue({
      status: 'success',
      data: { available: { ABC: 5 } },
    })

    const wrapper = mount(NotEnoughToken)
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0)) // wait for async mounted

    // token title
    expect(wrapper.find('h1').text()).toBe('Not enough ABC to withdraw')
    // token image
    expect(wrapper.find('img').attributes('src')).toBe('abc.png')
    // balance row
    expect(wrapper.html()).toContain('5 ABC')
    // minWithdrawal row
    expect(wrapper.html()).toContain('10 ABC')
    // fee row
    expect(wrapper.html()).toContain('1 ABC')
    // chain info
    expect(wrapper.html()).toContain('Ethereum - eth')
    // Back button
    expect(wrapper.html()).toContain('Back')
  })

  it('shows error message when balances API fails', async () => {
    getAllTokensMock.mockResolvedValue([
      {
        symbol: 'ABC',
        imageDataUrl: 'abc.png',
        withdrawalFee: 1,
        minWithdrawal: 10,
      },
    ])
    getChainsForTokenMock.mockResolvedValue([
      { name: 'eth', fullName: 'Ethereum' },
    ])
    getBalancesMock.mockResolvedValue({ status: 'error' })

    const wrapper = mount(NotEnoughToken)
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))

    expect(wrapper.find('p.text-red-500').text()).toBe(
      'Failed to fetch balances'
    )
  })

  it('shows error message when API throws exception', async () => {
    getAllTokensMock.mockRejectedValue(new Error('fail'))
    getChainsForTokenMock.mockRejectedValue(new Error('fail'))
    getBalancesMock.mockRejectedValue(new Error('fail'))

    const wrapper = mount(NotEnoughToken)
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))

    expect(wrapper.find('p.text-red-500').text()).toBe('Failed to fetch data')
  })

  it('handles missing token or chain gracefully', async () => {
    getAllTokensMock.mockResolvedValue([
      { symbol: 'XYZ', imageDataUrl: '', withdrawalFee: 0, minWithdrawal: 0 },
    ])
    getChainsForTokenMock.mockResolvedValue([
      { name: 'bnb', fullName: 'Binance' },
    ])
    getBalancesMock.mockResolvedValue({
      status: 'success',
      data: { available: {} },
    })

    const wrapper = mount(NotEnoughToken)
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))

    expect(wrapper.find('h1').text()).toBe('Not enough ABC to withdraw')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.html()).toContain('0 ABC')
  })

  it('renders errorMessage prop when passed', async () => {
    getAllTokensMock.mockResolvedValue([])
    getChainsForTokenMock.mockResolvedValue([])
    getBalancesMock.mockResolvedValue({
      status: 'success',
      data: { available: {} },
    })

    const wrapper = mount(NotEnoughToken)
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))

    wrapper.vm.errorMessage = 'Custom error'
    await wrapper.vm.$nextTick()
    expect(wrapper.find('p.text-red-500').text()).toBe('Custom error')
  })
})
