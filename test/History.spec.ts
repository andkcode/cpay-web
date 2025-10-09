// test/pages/history/index.spec.ts
import { mount, VueWrapper } from '@vue/test-utils'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import flushPromises from 'flush-promises'
import { defineComponent } from 'vue'
import Page from '@/pages/history/index.vue'

vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: { apiBase: 'https://api.test', botSecret: 'secret' },
  }),
  useState: (key: string, init: () => any) => ({ value: init() }),
}))

const neverResolving = () => new Promise(() => {})

const mockGetUserDeposits = vi.fn()
const mockGetUserWithdrawals = vi.fn()
const mockGetUserInvoices = vi.fn()
const mockGetUserChecks = vi.fn()
const mockGetAllTokens = vi.fn()

// Update the vi.mock calls to return these consistent mocks
vi.mock('@/composables/useDepositHistoryApi', () => {
  return {
    useDepositHistoryApi: () => ({
      getUserDeposits: mockGetUserDeposits,
      getUserWithdrawals: mockGetUserWithdrawals,
    }),
  }
})

vi.mock('@/composables/useInvoiceApi', () => {
  return {
    useInvoiceApi: () => ({
      getUserInvoices: mockGetUserInvoices,
    }),
  }
})

vi.mock('@/composables/useCheckApi', () => {
  return {
    useCheckApi: () => ({
      getUserChecks: mockGetUserChecks,
    }),
  }
})

vi.mock('@/composables/useTokenApi', () => {
  return {
    useTokenApi: () => ({
      getAllTokens: mockGetAllTokens,
    }),
  }
})

function getMocks() {
  return {
    deposit: {
      getUserDeposits: mockGetUserDeposits,
      getUserWithdrawals: mockGetUserWithdrawals,
    },
    invoice: {
      getUserInvoices: mockGetUserInvoices,
    },
    check: {
      getUserChecks: mockGetUserChecks,
    },
    token: {
      getAllTokens: mockGetAllTokens,
    },
  }
}

// Mock vue-router useRoute/useRouter because Nuxt auto-imports them
const pushMock = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
  useRouter: () => ({ push: pushMock }),
}))

// Simple stub components so we can assert props on TransactionHistory
const SpinnerStub = defineComponent({
  name: 'Spinner',
  template: '<div class="spinner-stub" />',
})

const TransactionHistoryStub = defineComponent({
  name: 'TransactionHistory',
  props: {
    transactions: { type: Array, required: true },
    userId: { type: Number, required: false },
    isClickable: { type: Boolean, required: false },
    showHeader: { type: Boolean, required: false },
  },
  template: '<div class="transaction-history-stub" />',
})

describe('@/pages/history/index.vue', () => {
  let wrapper: VueWrapper<any>

  beforeEach(() => {
    // reset router push
    pushMock.mockReset()
    // clear any global Telegram
    // @ts-ignore
    delete (globalThis.window as any).Telegram
    // reset localStorage
    window.localStorage.removeItem('telegramUser')
    wrapper = undefined as unknown as VueWrapper<any>
  })

  afterEach(() => {
    vi.clearAllMocks()
    if (wrapper) wrapper.unmount()
  })

  it('should show loading state when API promises are pending', async () => {
    const { deposit, invoice, check, token } = getMocks()

    // make APIs never resolve so loading remains true
    deposit.getUserDeposits.mockReturnValue(neverResolving())
    deposit.getUserWithdrawals.mockReturnValue(neverResolving())
    invoice.getUserInvoices.mockReturnValue(neverResolving())
    check.getUserChecks.mockReturnValue(neverResolving())
    token.getAllTokens.mockReturnValue(neverResolving())

    wrapper = mount(Page, {
      global: {
        stubs: {
          Spinner: SpinnerStub,
          TransactionHistory: TransactionHistoryStub,
        },
      },
    })

    // Spinner should be present immediately (loading true initially)
    expect(wrapper.findComponent(SpinnerStub).exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading transactions...')
  })

  it('should render TransactionHistory with mapped transactions after successful fetch', async () => {
    const { deposit, invoice, check, token } = getMocks()

    const sampleDeposits = [
      {
        id: 1,
        amount: 10,
        token: 'ABC',
        createdAt: '2025-09-01T12:00:00Z',
        status: 'COMPLETED',
      },
    ]
    const sampleWithdrawals = [
      {
        id: 2,
        amount: 5,
        token: 'ABC',
        createdAt: '2025-09-02T12:00:00Z',
        status: 'PENDING',
      },
    ]
    const sampleInvoices = [
      {
        id: 3,
        publicId: 'inv-1',
        amount: 2.5,
        tokenSymbol: 'ABC',
        createdAt: '2025-09-03T12:00:00Z',
        status: 'SENT',
        creatorTelegramId: 123,
      },
    ]
    const sampleChecks = [
      {
        id: 4,
        publicId: 'chk-1',
        amount: 1.25,
        token: 'ABC',
        createdAt: '2025-09-04T12:00:00Z',
        status: 'ACTIVATED',
        creatorTelegramId: 999,
      },
    ]
    const tokens = [{ symbol: 'ABC', price: 2 }]

    deposit.getUserDeposits.mockResolvedValue({
      status: 'success',
      data: sampleDeposits,
    })
    deposit.getUserWithdrawals.mockResolvedValue({
      status: 'success',
      data: sampleWithdrawals,
    })
    invoice.getUserInvoices.mockResolvedValue({
      status: 'success',
      data: sampleInvoices,
    })
    check.getUserChecks.mockResolvedValue({
      status: 'success',
      data: sampleChecks,
    })
    token.getAllTokens.mockResolvedValue(tokens)

    // Put a telegramUser in localStorage to set userId
    window.localStorage.setItem('telegramUser', JSON.stringify({ id: 123 }))

    wrapper = mount(Page, {
      global: {
        stubs: {
          Spinner: SpinnerStub,
          TransactionHistory: TransactionHistoryStub,
        },
      },
    })

    await flushPromises()

    // Spinner must be gone
    expect(wrapper.findComponent(SpinnerStub).exists()).toBe(false)

    // TransactionHistory stub must be rendered and receive props
    const txComp = wrapper.findComponent(TransactionHistoryStub)
    expect(txComp.exists()).toBe(true)

    const props = txComp.props()
    // Should pass combined transactions (length 4)
    expect(Array.isArray(props.transactions)).toBe(true)
    expect(props.transactions.length).toBe(4)

    // Check that invoices and checks preserved publicId when present
    const invoiceTx = props.transactions.find((t: any) => t.type === 'invoice')
    const checkTx = props.transactions.find((t: any) => t.type === 'check')
    expect(invoiceTx).toBeTruthy()
    expect(checkTx).toBeTruthy()
    expect(invoiceTx.publicId).toBe('inv-1')
    expect(checkTx.publicId).toBe('chk-1')

    // userId prop should come from localStorage
    expect(Number(props.userId)).toBe(123)
    expect(props.isClickable).toBe(true)
    expect(props.showHeader).toBe(false)
  })

  it('should display error message when one of the API calls fails', async () => {
    const { deposit, invoice, check, token } = getMocks()

    deposit.getUserDeposits.mockResolvedValue({
      status: 'error',
      message: 'Deposits failed',
    })
    deposit.getUserWithdrawals.mockResolvedValue({
      status: 'success',
      data: [],
    })
    invoice.getUserInvoices.mockResolvedValue({ status: 'success', data: [] })
    check.getUserChecks.mockResolvedValue({ status: 'success', data: [] })
    token.getAllTokens.mockResolvedValue([])

    wrapper = mount(Page, {
      global: {
        stubs: {
          Spinner: SpinnerStub,
          TransactionHistory: TransactionHistoryStub,
        },
      },
    })

    await flushPromises()

    // Should show the error message from the thrown error
    expect(wrapper.text()).toContain('Deposits failed')
    // Spinner should be hidden after failure
    expect(wrapper.findComponent(SpinnerStub).exists()).toBe(false)
    // TransactionHistory should not be rendered
    expect(wrapper.findComponent(TransactionHistoryStub).exists()).toBe(false)
  })

  it('should call Telegram WebApp methods on mount and react to BackButton click', async () => {
    const { deposit, invoice, check, token } = getMocks()

    // Make APIs resolve quickly with empty arrays so fetchHistory finishes
    deposit.getUserDeposits.mockResolvedValue({ status: 'success', data: [] })
    deposit.getUserWithdrawals.mockResolvedValue({
      status: 'success',
      data: [],
    })
    invoice.getUserInvoices.mockResolvedValue({ status: 'success', data: [] })
    check.getUserChecks.mockResolvedValue({ status: 'success', data: [] })
    token.getAllTokens.mockResolvedValue([])

    // Mock Telegram WebApp with spies and capture backButton callback
    const readySpy = vi.fn()
    const expandSpy = vi.fn()
    const backShowSpy = vi.fn()
    let backCallback: (() => void) | null = null
    const webAppMock = {
      ready: readySpy,
      expand: expandSpy,
      BackButton: {
        show: backShowSpy,
        onClick: (cb: () => void) => {
          backCallback = cb
        },
      },
    }
    // attach to window.Telegram.WebApp
    // @ts-ignore
    globalThis.window.Telegram = { WebApp: webAppMock }

    wrapper = mount(Page, {
      global: {
        stubs: {
          Spinner: SpinnerStub,
          TransactionHistory: TransactionHistoryStub,
        },
      },
    })

    await flushPromises()

    expect(readySpy).toHaveBeenCalled()
    expect(expandSpy).toHaveBeenCalled()
    expect(backShowSpy).toHaveBeenCalled()

    // simulate clicking back button via calling captured callback
    expect(typeof backCallback).toBe('function')
    // ensure router.push not called yet
    expect(pushMock).not.toHaveBeenCalled()

    // call callback and assert router.push was invoked
    backCallback && backCallback()
    expect(pushMock).toHaveBeenCalledWith(`/`)
  })
})
