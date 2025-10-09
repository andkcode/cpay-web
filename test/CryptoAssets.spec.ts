import { mount, flushPromises } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Assets from '../components/CryptoAssets.vue'
import BalanceButton from '../components/BalanceButton.vue'

// Mock child components
vi.mock('@/components/BalanceButton.vue', () => ({
  default: {
    name: 'BalanceButton',
    template: '<button @click="$emit(\'toggle\')">Toggle</button>',
    props: ['show'],
  },
}))

vi.mock('@/components/Spinner.vue', () => ({
  default: {
    name: 'Spinner',
    template: '<div class="spinner">Loading...</div>',
  },
}))

// Mock composables
const mockGetAllTokens = vi.fn()
const mockGetBalances = vi.fn()

vi.mock('../composables/useTokenApi', () => ({
  useTokenApi: () => ({ getAllTokens: mockGetAllTokens }),
}))
vi.mock('../composables/useBalanceApi', () => ({
  useBalanceApi: () => ({ getBalances: mockGetBalances }),
}))

// Router mock
const push = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push }),
}))

const sampleTokens = [
  {
    id: '1',
    symbol: 'BTC',
    name: 'Bitcoin',
    price: 30000,
    changePrice: 2,
    imageDataUrl: 'btc.png',
  },
  {
    id: '2',
    symbol: 'ETH',
    name: 'Ethereum',
    price: 2000,
    changePrice: -1.5,
    imageDataUrl: 'eth.png',
  },
]

const sampleBalances = {
  data: { available: { BTC: 0.1, ETH: 2 } },
}

describe('Assets.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders loading state', async () => {
    mockGetAllTokens.mockResolvedValue([])
    mockGetBalances.mockResolvedValue({ data: { available: {} } })

    const wrapper = mount(Assets, { props: { showBalance: true } })
    expect(wrapper.find('.spinner').exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading assets...')
  })

  it('renders assets after loading', async () => {
    mockGetAllTokens.mockResolvedValue(sampleTokens)
    mockGetBalances.mockResolvedValue(sampleBalances)

    const wrapper = mount(Assets, { props: { showBalance: true } })
    await flushPromises()

    const items = wrapper.findAll('li')
    expect(items.length).toBe(2)
    expect(items[1].text()).toContain('Bitcoin')
    expect(items[0].text()).toContain('Ethereum')
  })

  it('formats balance correctly when showBalance=true', async () => {
    mockGetAllTokens.mockResolvedValue(sampleTokens)
    mockGetBalances.mockResolvedValue(sampleBalances)

    const wrapper = mount(Assets, { props: { showBalance: true } })
    await flushPromises()

    expect(wrapper.text()).toContain('0.1 BTC')
    expect(wrapper.text()).toContain('$3,000')

    expect(wrapper.text()).toContain('2 ETH')
    expect(wrapper.text()).toContain('$4,000')
  })

  it('hides balance when showBalance=false', async () => {
    mockGetAllTokens.mockResolvedValue(sampleTokens)
    mockGetBalances.mockResolvedValue(sampleBalances)

    const wrapper = mount(Assets, { props: { showBalance: false } })
    await flushPromises()

    expect(wrapper.text()).toContain('•••')
    expect(wrapper.text()).not.toContain('0.1 BTC')
  })

  it('applies positive/negative/neutral color classes', async () => {
    const tokens = [
      { ...sampleTokens[0], changePrice: 2 },
      { ...sampleTokens[1], changePrice: -3 },
      {
        id: '3',
        symbol: 'USDT',
        name: 'Tether',
        price: 1,
        changePrice: 0,
        imageDataUrl: 'usdt.png',
      },
    ]
    mockGetAllTokens.mockResolvedValue(tokens)
    mockGetBalances.mockResolvedValue({
      data: { available: { BTC: 1, ETH: 1, USDT: 1 } },
    })

    const wrapper = mount(Assets, { props: { showBalance: true } })
    await flushPromises()

    const spans = wrapper.findAll('span.text-sm')
    expect(spans.some((s) => s.classes().includes('text-green-500'))).toBe(true)
    expect(spans.some((s) => s.classes().includes('text-red-500'))).toBe(true)
    expect(spans.some((s) => s.classes().includes('text-gray-400'))).toBe(true)
  })

  it('filters out small balances when toggle active', async () => {
    mockGetAllTokens.mockResolvedValue(sampleTokens)
    mockGetBalances.mockResolvedValue({
      data: { available: { BTC: 0.00001, ETH: 2 } },
    })

    const wrapper = mount(Assets, { props: { showBalance: true } })
    await flushPromises() // wait for data

    wrapper.vm.showSmallBalances = true
    await flushPromises()

    expect(wrapper.findAll('li').length).toBe(1)
    expect(wrapper.text()).toContain('Ethereum')
  })

  it('navigates when clicking asset', async () => {
    mockGetAllTokens.mockResolvedValue(sampleTokens)
    mockGetBalances.mockResolvedValue(sampleBalances)

    const wrapper = mount(Assets, { props: { showBalance: true } })
    await flushPromises()

    await wrapper.findAll('li')[0].trigger('click')
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({ path: expect.stringMatching(/^\/asset\//) })
    )
  })

  it('handles API errors gracefully', async () => {
    mockGetAllTokens.mockRejectedValue(new Error('API error'))
    mockGetBalances.mockResolvedValue(sampleBalances)

    const wrapper = mount(Assets, { props: { showBalance: true } })
    await flushPromises()

    expect(wrapper.findAll('li').length).toBe(0)
    expect(wrapper.html()).toContain('ASSETS')
  })

  it('formats price correctly with decimals', async () => {
    const tokens = [
      {
        id: '3',
        symbol: 'XRP',
        name: 'Ripple',
        price: 0.123456,
        changePrice: 0,
        imageDataUrl: 'xrp.png',
      },
    ]
    mockGetAllTokens.mockResolvedValue(tokens)
    mockGetBalances.mockResolvedValue({ data: { available: { XRP: 10 } } })

    const wrapper = mount(Assets, { props: { showBalance: true } })
    await flushPromises()

    expect(wrapper.text()).toContain('$0.12')
  })
})
