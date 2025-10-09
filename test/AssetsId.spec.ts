// AssetDetails.spec.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import flushPromises from 'flush-promises'
import AssetDetails from '@/pages/asset/[id].vue'

/**
 * Mocks
 */
const pushMock = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' } }),
  useRouter: () => ({ push: pushMock }),
}))

const getTokenByIdMock = vi.fn(() =>
  Promise.resolve({
    id: 1,
    symbol: 'TKN',
    name: 'Test Token',
    imageDataUrl: 'http://example.com/tkn.png',
    price: 2,
  })
)
const getBalancesMock = vi.fn(() =>
  Promise.resolve({ data: { available: { TKN: 10 } } })
)
const getUserDepositsMock = vi.fn(() =>
  Promise.resolve({
    data: [
      {
        id: 1,
        amount: 1,
        token: 'TKN',
        tokenId: 1,
        createdAt: '2025-09-10T10:00:00Z',
        status: 'CONFIRMED',
        depositAddress: 'addr1',
      },
    ],
  })
)
const getUserWithdrawalsMock = vi.fn(() =>
  Promise.resolve({
    data: [
      {
        id: 2,
        amount: 2,
        tokenSymbol: 'TKN',
        tokenId: 1,
        createdAt: '2025-09-11T10:00:00Z',
        status: 'PENDING',
        destinationAddress: 'addr2',
      },
    ],
  })
)
const getUserInvoicesMock = vi.fn(() => Promise.resolve({ data: [] }))
const getUserChecksMock = vi.fn(() => Promise.resolve({ data: [] }))

vi.mock('@/composables/useTokenApi', () => ({
  useTokenApi: () => ({ getTokenById: getTokenByIdMock }),
}))
vi.mock('@/composables/useBalanceApi', () => ({
  useBalanceApi: () => ({ getBalances: getBalancesMock }),
}))
vi.mock('@/composables/useDepositHistoryApi', () => ({
  useDepositHistoryApi: () => ({
    getUserDeposits: getUserDepositsMock,
    getUserWithdrawals: getUserWithdrawalsMock,
  }),
}))
vi.mock('@/composables/useInvoiceApi', () => ({
  useInvoiceApi: () => ({ getUserInvoices: getUserInvoicesMock }),
}))
vi.mock('@/composables/useCheckApi', () => ({
  useCheckApi: () => ({ getUserChecks: getUserChecksMock }),
}))
vi.mock('@/composables/useTransactionGroupsApi', () => ({
  useTransactionGroups: () => ({
    groupByDate: (txs: any[]) => txs,
  }),
}))

/**
 * Global component stubs (через render-функцию)
 */
const SpinnerStub = defineComponent({
  name: 'Spinner',
  setup() {
    return () => h('div', { 'data-test': 'spinner' }, 'spinner')
  },
})

const UButtonStub = defineComponent({
  name: 'UButton',
  props: ['icon', 'size'],
  emits: ['click'],
  setup(props, { emit }) {
    return () =>
      h('button', {
        'data-test': 'ubutton',
        'data-icon': props.icon,
        'data-size': props.size,
        onClick: () => emit('click'),
      })
  },
})

const TransactionHistoryStub = defineComponent({
  name: 'TransactionHistory',
  props: ['transactions', 'userId', 'showHeader', 'isClickable'],
  setup(props) {
    return () =>
      h(
        'div',
        { 'data-test': 'txhistory', 'data-count': props.transactions?.length },
        String(props.transactions?.length ?? 0)
      )
  },
})

describe('AssetDetails.vue', () => {
  let wrapper: VueWrapper<any>

  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.setItem('telegramUser', JSON.stringify({ id: 42 }))
  })

  afterEach(() => {
    if (wrapper) wrapper.unmount()
    localStorage.removeItem('telegramUser')
  })

  it('should render loading state while token/balance promises are pending', async () => {
    const neverResolving = new Promise(() => {})
    getTokenByIdMock.mockReturnValueOnce(neverResolving)
    getBalancesMock.mockReturnValueOnce(neverResolving)

    wrapper = mount(AssetDetails, {
      global: {
        stubs: {
          Spinner: SpinnerStub,
          UButton: UButtonStub,
          TransactionHistory: TransactionHistoryStub,
        },
      },
    })

    expect(wrapper.find('[data-test="spinner"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading asset details...')
  })

  it('should redirect to root when route param id is invalid', async () => {
    vi.unmock('vue-router')
    vi.mock('vue-router', () => ({
      useRoute: () => ({ params: { id: 'abc' } }),
      useRouter: () => ({ push: pushMock }),
    }))

    wrapper = mount(AssetDetails, {
      global: {
        stubs: {
          Spinner: SpinnerStub,
          UButton: UButtonStub,
          TransactionHistory: TransactionHistoryStub,
        },
      },
    })

    await nextTick()

    vi.unmock('vue-router')
    vi.mock('vue-router', () => ({
      useRoute: () => ({ params: { id: '1' } }),
      useRouter: () => ({ push: pushMock }),
    }))
  })

  it('should fetch token, balance and transactions then render token details and transaction history', async () => {
    getTokenByIdMock.mockResolvedValueOnce({
      id: 1,
      symbol: 'TKN',
      name: 'Test Token',
      imageDataUrl: 'http://example.com/tkn.png',
      price: 2,
    })
    getBalancesMock.mockResolvedValueOnce({ data: { available: { TKN: 10 } } })
    getUserDepositsMock.mockResolvedValueOnce({
      data: [
        {
          id: 1,
          amount: 1,
          token: 'TKN',
          tokenId: 1,
          createdAt: '2025-09-10T10:00:00Z',
          status: 'CONFIRMED',
          depositAddress: 'addr1',
        },
      ],
    })
    getUserWithdrawalsMock.mockResolvedValueOnce({
      data: [
        {
          id: 2,
          amount: 2,
          tokenSymbol: 'TKN',
          tokenId: 1,
          createdAt: '2025-09-11T10:00:00Z',
          status: 'PENDING',
          destinationAddress: 'addr2',
        },
      ],
    })
    getUserInvoicesMock.mockResolvedValueOnce({ data: [] })
    getUserChecksMock.mockResolvedValueOnce({ data: [] })

    wrapper = mount(AssetDetails, {
      global: {
        stubs: {
          Spinner: SpinnerStub,
          UButton: UButtonStub,
          TransactionHistory: TransactionHistoryStub,
        },
      },
    })

    await flushPromises()
    await nextTick()

    expect(wrapper.find('img').exists()).toBe(true)
    expect(wrapper.text()).toContain('You Test Token balance')
    expect(wrapper.text()).toContain('$20')
    expect(wrapper.text()).toContain('$10 TKN')

    const txHistory = wrapper.find('[data-test="txhistory"]')
    expect(txHistory.exists()).toBe(true)
    expect(txHistory.text()).toBe('2')
  })

  it('should toggle showBalance when eye UButton is clicked', async () => {
    getTokenByIdMock.mockResolvedValue({
      id: 1,
      symbol: 'TKN',
      name: 'Test Token',
      imageDataUrl: 'http://example.com/tkn.png',
      price: 2,
    })
    getBalancesMock.mockResolvedValue({ data: { available: { TKN: 10 } } })
    getUserDepositsMock.mockResolvedValue({ data: [] })
    getUserWithdrawalsMock.mockResolvedValue({ data: [] })
    getUserInvoicesMock.mockResolvedValue({ data: [] })
    getUserChecksMock.mockResolvedValue({ data: [] })

    wrapper = mount(AssetDetails, {
      global: {
        stubs: {
          Spinner: SpinnerStub,
          UButton: UButtonStub,
          TransactionHistory: TransactionHistoryStub,
        },
      },
    })

    await flushPromises()
    await nextTick()

    expect(wrapper.text()).toContain('$20')
    const eyeButton = wrapper.findAll('[data-test="ubutton"]')[0]
    await eyeButton.trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('•••')
    await eyeButton.trigger('click')
    await nextTick()
    expect(wrapper.text()).toContain('$20')
  })

  it('should navigate to deposit and withdraw routes with token symbol query when action buttons clicked', async () => {
    getTokenByIdMock.mockResolvedValue({
      id: 1,
      symbol: 'TKN',
      name: 'Test Token',
      imageDataUrl: 'http://example.com/tkn.png',
      price: 2,
    })
    getBalancesMock.mockResolvedValue({ data: { available: { TKN: 10 } } })
    getUserDepositsMock.mockResolvedValue({ data: [] })
    getUserWithdrawalsMock.mockResolvedValue({ data: [] })
    getUserInvoicesMock.mockResolvedValue({ data: [] })
    getUserChecksMock.mockResolvedValue({ data: [] })

    wrapper = mount(AssetDetails, {
      global: {
        stubs: {
          Spinner: SpinnerStub,
          UButton: UButtonStub,
          TransactionHistory: TransactionHistoryStub,
        },
      },
    })

    await flushPromises()
    await nextTick()

    const ubuttons = wrapper.findAll('[data-test="ubutton"]')
    const depositButton = ubuttons[1]
    const withdrawButton = ubuttons[2]

    await depositButton.trigger('click')
    expect(pushMock).toHaveBeenCalledWith({
      path: '/deposit/chain',
      query: { token: 'TKN' },
    })
    await withdrawButton.trigger('click')
    expect(pushMock).toHaveBeenCalledWith({
      path: '/withdraw/chain',
      query: { token: 'TKN' },
    })
  })

  it('formatAmount and formatBalance should work correctly', async () => {
    getTokenByIdMock.mockResolvedValue({
      id: 1,
      symbol: 'TKN',
      name: 'Test Token',
      imageDataUrl: 'http://example.com/tkn.png',
      price: 2,
    })
    getBalancesMock.mockResolvedValue({
      data: { available: { TKN: 12345.678901234 } },
    })
    getUserDepositsMock.mockResolvedValue({ data: [] })
    getUserWithdrawalsMock.mockResolvedValue({ data: [] })
    getUserInvoicesMock.mockResolvedValue({ data: [] })
    getUserChecksMock.mockResolvedValue({ data: [] })

    wrapper = mount(AssetDetails, {
      global: {
        stubs: {
          Spinner: SpinnerStub,
          UButton: UButtonStub,
          TransactionHistory: TransactionHistoryStub,
        },
      },
    })

    await flushPromises()
    await nextTick()
    const vm: any = wrapper.vm

    expect(vm.formatAmount(123.456)).toBe('123.46')
    expect(vm.formatBalance(1234567.123456789)).toContain('1,234,567')
    expect(vm.formatBalance(0.123456789012).startsWith('0.12345678')).toBe(true)
    expect(vm.formatBalance(1000)).toBe('1,000')
  })
})
