import { mount, VueWrapper, flushPromises } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import BalanceView from '@/pages/index.vue'
import Spinner from '@/components/Spinner.vue'
import { ref } from 'vue'
import { nextTick } from 'vue'
import CryptoAssets from '@/components/CryptoAssets.vue'

// Моки composables
const mockGetBalances = vi.fn()
const mockGetAllTokens = vi.fn()

vi.mock('@/composables/useBalanceApi', () => ({
  useBalanceApi: () => ({ getBalances: mockGetBalances }),
}))

vi.mock('@/composables/useTokenApi', () => ({
  useTokenApi: () => ({ getAllTokens: mockGetAllTokens }),
}))

vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: { apiBase: 'https://api.test', botSecret: 'secret' },
  }),
  useState: (key: string, init: () => any) => ({ value: init() }),
}))

const mockPath = ref('/')
const mockRouterPush = vi.fn((p: string) => {
  mockPath.value = p
})
const mockRouterBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush, back: mockRouterBack }),
  useRoute: () => ({ path: mockPath.value }),
}))

describe('BalanceView.vue', () => {
  let wrapper: VueWrapper<any>
  const mockWebApp = {
    ready: vi.fn(),
    expand: vi.fn(),
    BackButton: {
      show: vi.fn(),
      hide: vi.fn(),
      onClick: vi.fn((cb: any) => cb()),
    },
    close: vi.fn(),
  }

  beforeEach(() => {
    Object.defineProperty(window, 'Telegram', {
      value: { WebApp: mockWebApp },
      writable: true,
      configurable: true,
    })
    vi.clearAllMocks()
  })

  afterEach(() => {
    delete (window as any).Telegram
  })

  // в разделе где объявлен mountComponent - заменяем/обновляем его:
  const mountComponent = async () => {
    wrapper = mount(BalanceView, {
      global: {
        stubs: {
          Spinner: { template: '<span />' },
          UButton: { template: '<button><slot/></button>' },
          UIcon: { template: '<span />' },
          CurrencyLink: { template: '<span />' },
          // явно задаём имя и data-test, чтобы VTU точно нашёл stub и props были доступны
          CryptoAssets: {
            name: 'CryptoAssets',
            props: ['showBalance'],
            template: '<div data-test="crypto-assets">{{ showBalance }}</div>',
          },
        },
      },
    })

    await flushPromises()
    await wrapper.vm.$nextTick()
    return wrapper
  }

  it('should render loading state initially', async () => {
    mockGetBalances.mockReturnValue(new Promise(() => {}))
    mockGetAllTokens.mockReturnValue(new Promise(() => {}))

    const wrapper = await mountComponent()
    expect(wrapper.findComponent(Spinner).exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading balance...')
  })

  it('should fetch balances and tokens on mount and hide loading', async () => {
    mockGetBalances.mockResolvedValue({ data: { available: { BTC: 1 } } })
    mockGetAllTokens.mockResolvedValue([{ symbol: 'BTC', price: 20000 }])

    const wrapper = await mountComponent()
    expect(mockGetBalances).toHaveBeenCalled()
    expect(mockGetAllTokens).toHaveBeenCalled()
    expect(wrapper.findComponent(Spinner).exists()).toBe(false)
    expect(wrapper.text()).toContain('Total balance in')
  })

  it('should format and display total balance when showBalance is true', async () => {
    mockGetBalances.mockResolvedValue({ data: { available: { BTC: 2 } } })
    mockGetAllTokens.mockResolvedValue([{ symbol: 'BTC', price: 10000 }])

    const wrapper = await mountComponent()
    expect(wrapper.find('h1').text()).toBe('20000')
  })

  it('should toggle balance visibility when button is clicked', async () => {
    mockGetBalances.mockResolvedValue({ data: { available: { ETH: 1 } } })
    mockGetAllTokens.mockResolvedValue([{ symbol: 'ETH', price: 2000 }])

    const wrapper = await mountComponent()
    const toggleBtn = wrapper.find('button')
    expect(wrapper.find('h1').text()).toBe('2000')
    await toggleBtn.trigger('click')
    expect(wrapper.find('h1').text()).toBe('•••')
  })

  it('should render navigation buttons for deposit, withdraw and history', async () => {
    mockGetBalances.mockResolvedValue({ data: {} })
    mockGetAllTokens.mockResolvedValue([])

    const wrapper = await mountComponent()
    const buttons = wrapper.findAll('button')
    expect(buttons.length).toBeGreaterThanOrEqual(4) // toggle + Deposit + Withdraw + History
    expect(wrapper.text()).toContain('Deposit')
    expect(wrapper.text()).toContain('Withdraw')
    expect(wrapper.text()).toContain('History')
  })

  it('should handle API errors gracefully', async () => {
    mockGetBalances.mockRejectedValue(new Error('API failed'))
    mockGetAllTokens.mockResolvedValue([])

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    await mountComponent()
    expect(errorSpy).toHaveBeenCalledWith(
      'Failed to fetch data:',
      expect.any(Error)
    )
    expect(wrapper.findComponent(Spinner).exists()).toBe(false)
    errorSpy.mockRestore()
  })

  it('should render CryptoAssets with correct props', async () => {
    mockGetBalances.mockResolvedValueOnce({ data: {} })
    mockGetAllTokens.mockResolvedValueOnce([])

    const wrapper = await mountComponent()

    const el = wrapper.find('[data-test="crypto-assets"]')
    expect(el.exists()).toBe(true)

    const comp = wrapper.findComponent({ name: 'CryptoAssets' })
    expect(comp.exists()).toBe(true)
    expect(comp.props('showBalance')).toBe(true)
  })
})
