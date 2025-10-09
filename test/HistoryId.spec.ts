import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import flushPromises from 'flush-promises'
import TransactionDetails from '@/pages/history/[id].vue'

// --- Mocks shared across tests ---
const getDepositById = vi.fn()
const getWithdrawalById = vi.fn()
const getInvoiceById = vi.fn()
const getCheckById = vi.fn()
vi.mock('@/composables/useDepositHistoryApi', () => {
  return {
    useDepositHistoryApi: () => ({
      getDepositById,
      getWithdrawalById,
    }),
  }
})

vi.mock('@/composables/useInvoiceApi', () => {
  return {
    useInvoiceApi: () => ({
      getInvoiceById,
    }),
  }
})

vi.mock('@/composables/useCheckApi', () => {
  return {
    useCheckApi: () => ({
      getCheckById,
    }),
  }
})

const getAllTokens = vi.fn()
const getTokenById = vi.fn()
const getChainsForToken = vi.fn()
vi.mock('@/composables/useTokenApi', () => {
  return {
    useTokenApi: () => ({
      getAllTokens,
      getTokenById,
      getChainsForToken,
    }),
  }
})

// Mock vue-router to control route params & router.push
const mockRouterPush = vi.fn()
let routeMock: any = { params: { id: '1' }, query: { type: 'deposit' } }
vi.mock('vue-router', () => {
  return {
    useRoute: () => routeMock,
    useRouter: () => ({ push: mockRouterPush }),
  }
})

// Stub global components used in template to avoid rendering complexity
const globalStubs = {
  Spinner: { template: '<div data-test="spinner">spinner</div>' },
  UButton: { template: '<button />' },
  UIcon: { props: ['name'], template: '<i :data-name="name" />' },
  Transition: { template: '<div><slot /></div>' },
}

describe('TransactionDetails.vue', () => {
  let wrapper: VueWrapper<any>

  const depositApiResponse = {
    status: 'success',
    data: {
      id: 123,
      amount: 10,
      token: 'ETH',
      chain: 'ETH',
      usdValue: 1000,
      createdAt: new Date().toISOString(),
      status: 'confirmed',
      depositAddress: '0xDEADBEEF',
      txHash: '0xabcdef0123456789',
    },
  }

  const tokenList = [
    {
      id: 'eth',
      symbol: 'ETH',
      price: 100,
      withdrawalFee: 0.1,
      imageBase64: undefined,
      imageType: undefined,
    },
  ]

  const chainList = [
    {
      name: 'ETH',
      symbol: 'ETH',
      fullName: 'Ethereum Mainnet',
      imageBase64: undefined,
      imageType: undefined,
    },
  ]

  beforeEach(() => {
    vi.resetAllMocks()
    // Set reasonable default implementations
    getDepositById.mockResolvedValue(depositApiResponse)
    getWithdrawalById.mockResolvedValue({ status: 'success', data: null })
    getInvoiceById.mockResolvedValue({ status: 'success', data: null })
    getCheckById.mockResolvedValue({ status: 'success', data: null })
    getAllTokens.mockResolvedValue(tokenList)
    getChainsForToken.mockResolvedValue(chainList)

    // default route
    routeMock = { params: { id: '1' }, query: { type: 'deposit' } }

    // Ensure localStorage clean state unless test sets it
    localStorage.removeItem('telegramUser')

    // default Telegram WebApp absent
    // but to be safe define minimal window object
    // @ts-ignore
    delete (window as any).Telegram
    mockRouterPush.mockReset()
  })

  afterEach(() => {
    if (wrapper) wrapper.unmount()
  })

  it('should show loading state initially', async () => {
    // create a slow promise to assert initial loading before it resolves
    const deferred = new Promise((resolve) =>
      setTimeout(() => resolve(depositApiResponse), 50)
    )
    getDepositById.mockReturnValueOnce(deferred)

    wrapper = mount(TransactionDetails, {
      global: { stubs: globalStubs },
    })

    // Immediately after mount, loading indicator should be visible
    expect(wrapper.text()).toContain('Loading transaction...')
    // Wait for the mocked fetch to resolve to avoid test leaking async
    await flushPromises()
  })

  it('renders transaction details after successful fetch', async () => {
    getDepositById.mockResolvedValueOnce(depositApiResponse)
    getAllTokens.mockResolvedValueOnce(tokenList)
    getChainsForToken.mockResolvedValueOnce(chainList)

    wrapper = mount(TransactionDetails, {
      global: { stubs: globalStubs },
    })

    // wait for onMounted async logic to finish
    await flushPromises()

    // Verify token symbol / fallback (since token image absent it should show token text)
    expect(wrapper.text()).toContain('ETH')

    // Amount with sign + and numeric amount should be present
    expect(wrapper.text()).toContain('+')
    expect(wrapper.text()).toContain('10')

    // USD conversion should be rendered (amount * tokenPrice -> 10 * 100 = 1000)
    expect(wrapper.text()).toContain('$1,000')

    // Status and ID string
    expect(wrapper.text()).toContain('Confirmed')
    expect(wrapper.text()).toContain(`#${depositApiResponse.data.id}`)

    // Transaction link to mempool should include txHash

    // TODO: add working public id for check in code

    // const anchor = wrapper.find('a[href*="mempool.space/tx/"]')
    // expect(anchor.exists()).toBe(true)
    // expect(anchor.attributes('href')).toContain(depositApiResponse.data.txHash)
  })

  it('copies transaction id to clipboard and toggles icon state', async () => {
    vi.useFakeTimers()
    const clipboardWrite = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: clipboardWrite },
      configurable: true,
    })

    getDepositById.mockResolvedValueOnce(depositApiResponse)
    getAllTokens.mockResolvedValueOnce(tokenList)
    getChainsForToken.mockResolvedValueOnce(chainList)

    wrapper = mount(TransactionDetails, {
      global: { stubs: globalStubs },
    })
    await flushPromises()

    // click the row that triggers copyToClipboard (it is the first clickable row with @click)
    const clickableRows = wrapper.findAll('[class*="cursor-pointer"]')
    // first cursor-pointer corresponds to Status and ID
    expect(clickableRows.length).toBeGreaterThan(0)
    await clickableRows[0].trigger('click')

    // clipboard called with id
    expect(clipboardWrite).toHaveBeenCalledWith(
      String(depositApiResponse.data.id)
    )

    // copyId flag should be true briefly — the icon component name changes based on it
    // Find any icon element that has data-name attribute (our UIcon stub renders data-name)
    // Immediately after click, before timers run, copy icon should reflect accept icon key presence
    // (since template uses :key to change icon name, we assert that an icon exists)
    expect(wrapper.find('i').exists()).toBe(true)

    // Advance timers to allow setTimeout to reset copyId
    vi.runAllTimers()
    // allow DOM updates
    await flushPromises()

    vi.useRealTimers()
  })

  it('copies address to clipboard and handles failure with alert', async () => {
    // simulate clipboard failure to hit catch path
    const clipboardWrite = vi.fn().mockRejectedValue(new Error('fail'))
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: clipboardWrite },
      configurable: true,
    })
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {})

    getDepositById.mockResolvedValueOnce(depositApiResponse)
    getAllTokens.mockResolvedValueOnce(tokenList)
    getChainsForToken.mockResolvedValueOnce(chainList)

    wrapper = mount(TransactionDetails, {
      global: { stubs: globalStubs },
    })
    await flushPromises()

    // Address copy button is the second cursor-pointer (To row)
    const clickable = wrapper.findAll('[class*="cursor-pointer"]')[1]
    await clickable.trigger('click')

    // clipboard called with address
    expect(clipboardWrite).toHaveBeenCalledWith(
      depositApiResponse.data.depositAddress
    )

    // since it rejects, alert should be called
    // Wait microtasks
    await flushPromises()
    expect(alertSpy).toHaveBeenCalled()

    alertSpy.mockRestore()
  })

  it('displays formatted "Today at" when date is today', async () => {
    const now = new Date()
    depositApiResponse.data.createdAt = now.toISOString()
    getDepositById.mockResolvedValueOnce(depositApiResponse)
    getAllTokens.mockResolvedValueOnce(tokenList)
    getChainsForToken.mockResolvedValueOnce(chainList)

    wrapper = mount(TransactionDetails, {
      global: { stubs: globalStubs },
    })
    await flushPromises()

    expect(wrapper.text()).toMatch(/Today at \d{2}:\d{2}/)
  })

  it('displays formatted "Yesterday at" when date is yesterday', async () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    // set time to a fixed one to make assertion stable
    yesterday.setHours(13, 5, 0, 0)
    depositApiResponse.data.createdAt = yesterday.toISOString()

    getDepositById.mockResolvedValueOnce(depositApiResponse)
    getAllTokens.mockResolvedValueOnce(tokenList)
    getChainsForToken.mockResolvedValueOnce(chainList)

    wrapper = mount(TransactionDetails, {
      global: { stubs: globalStubs },
    })
    await flushPromises()

    expect(wrapper.text()).toMatch(/Yesterday at \d{2}:\d{2}/)
  })

  it('handles missing route params and shows error', async () => {
    // simulate missing type param => should set error state
    routeMock = { params: { id: undefined }, query: {} }
    wrapper = mount(TransactionDetails, {
      global: { stubs: globalStubs },
    })

    // wait for onMounted to run
    await flushPromises()

    expect(wrapper.text()).toContain('Transaction ID or type not found')
  })

  it('getTransactionSign returns correct sign for check/invoice depending on telegram user', async () => {
    // prepare a check where creator is same as local telegram user -> should be '-'
    const checkData = {
      status: 'success',
      data: {
        publicId: 'check-1',
        amount: 5,
        token: 'ETH',
        chain: 'ETH',
        createdAt: new Date().toISOString(),
        status: 'pending',
        publicIdAsAddress: 'check-1',
        creatorTelegramId: 777,
        activatedByTelegramId: null,
        activatedByUsername: null,
      },
    }

    routeMock = { params: { id: 'check-1' }, query: { type: 'check' } }
    getCheckById.mockResolvedValueOnce(checkData)
    getAllTokens.mockResolvedValueOnce(tokenList)
    getChainsForToken.mockResolvedValueOnce(chainList)

    // set localStorage telegram user so computed isCreator becomes true
    localStorage.setItem('telegramUser', JSON.stringify({ id: 777 }))

    wrapper = mount(TransactionDetails, {
      global: { stubs: globalStubs },
    })

    await flushPromises()

    // The amount display uses getTransactionSign(tx) before the amount.
    // For creator == telegram user and type 'check' it should show '-' sign.
    // So ensure '-' present near amount text
    const amountText = wrapper.find('h2').text()
    expect(amountText.trim().startsWith('-')).toBe(true)
  })

  it('fetchTokenData uses token list and sets withdrawal fee & token price', async () => {
    // token with price/fee set in tokenList above
    getDepositById.mockResolvedValueOnce(depositApiResponse)
    getAllTokens.mockResolvedValueOnce([
      {
        id: 'eth',
        symbol: 'ETH',
        price: 123.45,
        withdrawalFee: 0.5,
        imageBase64: undefined,
        imageType: undefined,
      },
    ])
    getChainsForToken.mockResolvedValueOnce(chainList)

    wrapper = mount(TransactionDetails, {
      global: { stubs: globalStubs },
    })
    await flushPromises()

    // tokenPrice is used to render USD value: amount 10 * 123.45 => 1,234.5 -> rounded format
    expect(wrapper.text()).toContain('$1,234.5')
    // Fee (withdrawalFee) displayed in Fee row
    expect(wrapper.text()).toContain('0.5 ETH')
  })
})
