import { mount, flushPromises } from '@vue/test-utils'
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
  beforeAll,
} from 'vitest'
import { nextTick } from 'vue'

// 🧩 ─── Global polyfill for SubmitEvent ──────────────────────────
beforeAll(() => {
  if (typeof window.SubmitEvent === 'undefined') {
    class SubmitEvent extends Event {
      constructor(type: string, params?: any) {
        super(type, params)
      }
    }
    // @ts-ignore
    window.SubmitEvent = SubmitEvent
  }
})

// 🧰 ─── Mocks ─────────────────────────────────────────────
const pushMock = vi.fn()
const createWithdrawalMock = vi.fn()
const getAllTokensMock = vi.fn()
const getChainsForTokenMock = vi.fn()

vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: { apiBase: 'https://api.test', botSecret: 'secret' },
  }),
  useState: (key: string, init: () => any) => ({ value: init() }),
}))

// ⚠️ важно: вынеси useRoute в переменную, чтобы потом vi.mocked работал
const mockedRoute = {
  query: {
    token: 'ETH',
    chain: 'Ethereum',
    amount: '1.5',
    address: '0xABC123',
  },
}

vi.mock('vue-router', () => ({
  useRoute: () => mockedRoute,
  useRouter: () => ({
    push: pushMock,
  }),
}))

vi.mock('@/composables/useWithdrawalApi', () => ({
  useWithdrawalApi: () => ({
    createWithdrawal: createWithdrawalMock,
  }),
}))

vi.mock('@/composables/useTokenApi', () => ({
  useTokenApi: () => ({
    getAllTokens: getAllTokensMock,
    getChainsForToken: getChainsForTokenMock,
  }),
}))

import ConfirmPage from '@/pages/withdraw/confirm.vue'
import Spinner from '@/components/Spinner.vue'

// 📝 ─── Clipboard & Telegram Mocks ────────────────────────
const writeTextMock = vi.fn()

Object.defineProperty(navigator, 'clipboard', {
  value: { writeText: writeTextMock },
  writable: true,
})

const backButtonOnClickMock = vi.fn()

beforeEach(() => {
  window.Telegram = {
    WebApp: {
      ready: vi.fn(),
      expand: vi.fn(),
      BackButton: {
        show: vi.fn(),
        onClick: backButtonOnClickMock,
      },
    },
  }
})

afterEach(() => {
  vi.clearAllMocks()
})

// 🧪 ─── Tests ─────────────────────────────────────────────
describe('ConfirmPage.vue', () => {
  const mockTokenData = [
    {
      symbol: 'ETH',
      price: 2000,
      withdrawalFee: 0.1,
      imageDataUrl: 'token.png',
    },
  ]

  const mockChainData = [
    {
      name: 'Ethereum',
      fullName: 'Ethereum Mainnet',
      imageDataUrl: 'chain.png',
    },
  ]

  const mountComponent = async () => {
    getAllTokensMock.mockResolvedValue(mockTokenData)
    getChainsForTokenMock.mockResolvedValue(mockChainData)
    const wrapper = mount(ConfirmPage)
    await flushPromises()
    return wrapper
  }

  it('renders loading state initially', async () => {
    const wrapper = mount(ConfirmPage)
    expect(wrapper.findComponent(Spinner).exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading details...')
  })

  it('fetches token and chain data and renders confirmation details', async () => {
    const wrapper = await mountComponent()

    expect(getAllTokensMock).toHaveBeenCalledTimes(1)
    expect(getChainsForTokenMock).toHaveBeenCalledWith('ETH')

    expect(wrapper.text()).toContain('Total amount')
    expect(wrapper.text()).toContain('Sending')
    expect(wrapper.text()).toContain('Fee')
    expect(wrapper.text()).toContain('Ethereum Mainnet (Ethereum)')
    expect(wrapper.text()).toContain('0xABC123')

    expect(wrapper.find('img[alt="token"]').attributes('src')).toBe('token.png')
    expect(wrapper.find('img[alt="chain"]').attributes('src')).toBe('chain.png')
  })

  it('redirects to /withdraw if token or chain is missing', async () => {
    mockedRoute.query = { token: '', chain: '', amount: '1', address: '0x123' }
    mount(ConfirmPage)
    await flushPromises()
    expect(pushMock).toHaveBeenCalledWith('/withdraw')

    // восстановить чтобы не сломать остальные тесты
    mockedRoute.query = {
      token: 'ETH',
      chain: 'Ethereum',
      amount: '1.5',
      address: '0xABC123',
    }
  })

  it('copies address to clipboard and toggles icon', async () => {
    const wrapper = await mountComponent()
    const copyIcon = wrapper.find('uicon[name="mi:copy"]')
    expect(copyIcon.exists()).toBe(true)
    copyIcon.element.click()
    expect(writeTextMock).toHaveBeenCalledWith('0xABC123')
    await flushPromises()
    console.log(wrapper.html())
    expect(
      wrapper.find('uicon[name="fluent-mdl2:accept-medium"]').exists()
    ).toBe(true)
  })

  it('registers Telegram BackButton.onClick and navigates', async () => {
    await mountComponent()
    expect(backButtonOnClickMock).toHaveBeenCalled()
    const callback = backButtonOnClickMock.mock.calls[0][0]
    callback()
    expect(pushMock).toHaveBeenCalledWith('/withdraw/chain?token=ETH')
  })

  // TODO: MAKE FAILER FOR CLIPBOARD ON ICON CLOSE NOT THE WINDOW

  it.skip('handles clipboard copy failure', async () => {
    writeTextMock.mockRejectedValueOnce(new Error('fail'))
    const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {})

    const wrapper = await mountComponent()

    // вызываем метод, который обрабатывает клик по иконке
    await wrapper.find('uicon[name="mi:copy"]').trigger('click')
    await flushPromises()

    expect(alertMock).toHaveBeenCalledWith(
      'Failed to copy address to clipboard'
    )
  })

  it('handles submitWithdrawal success flow', async () => {
    createWithdrawalMock.mockResolvedValue({
      status: 'success',
      data: { id: 1 },
    })
    const wrapper = await mountComponent()
    await wrapper.find('button').element.click()
    await flushPromises()
    expect(createWithdrawalMock).toHaveBeenCalledWith(
      'ETH',
      'Ethereum',
      '1.5',
      '0xABC123'
    )
    expect(pushMock).toHaveBeenCalledWith({
      path: '/withdraw/success',
      query: { withdrawalData: JSON.stringify({ id: 1 }) },
    })
  })

  it('handles submitWithdrawal failure flow', async () => {
    createWithdrawalMock.mockResolvedValue({
      status: 'error',
      message: 'Withdrawal failed',
    })
    const wrapper = await mountComponent()
    await wrapper.find('button').element.click()
    await flushPromises()
    expect(wrapper.text()).toContain('Withdrawal failed')
  })

  it('handles submitWithdrawal error gracefully', async () => {
    createWithdrawalMock.mockRejectedValueOnce(new Error('boom'))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const wrapper = await mountComponent()
    await wrapper.find('button').element.click()
    await flushPromises()

    expect(wrapper.text()).toContain('Error while processing withdrawal')
    expect(errorSpy).toHaveBeenCalled()
  })
})
