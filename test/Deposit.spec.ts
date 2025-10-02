import { mount, VueWrapper } from '@vue/test-utils'
import Deposit from '@/pages/deposit/index.vue'
import Spinner from '@/components/Spinner.vue'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { useRouter } from 'vue-router'

// Моки composables
const mockGetBalances = vi.fn()
const mockGetAllTokens = vi.fn()

vi.mock('@/composables/useBalanceApi', () => ({
  useBalanceApi: () => ({ getBalances: mockGetBalances }),
}))

vi.mock('@/composables/useTokenApi', () => ({
  useTokenApi: () => ({ getAllTokens: mockGetAllTokens }),
}))

// Мок роутера
const mockRouterPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush }),
}))

describe('Deposit.vue', () => {
  let wrapper: VueWrapper<any>
  const tokensMock = [
    { symbol: 'BTC', name: 'Bitcoin', imageDataUrl: 'btc.png' },
    { symbol: 'ETH', name: 'Ethereum', imageDataUrl: 'eth.png' },
  ]

  beforeEach(() => {
    mockGetBalances.mockResolvedValue({ data: { available: {} } })
    mockGetAllTokens.mockResolvedValue(tokensMock)

    wrapper = mount(Deposit, {
      global: { stubs: { Spinner } },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should render title correctly', () => {
    expect(wrapper.find('h2').text()).toBe('DEPOSIT CRYPTOCURRENCY')
  })

  it('should show loading spinner initially', () => {
    // Create promises that never resolve
    mockGetBalances.mockReturnValue(new Promise(() => {}))
    mockGetAllTokens.mockReturnValue(new Promise(() => {}))
    
    wrapper = mount(Deposit, {
      global: { stubs: { Spinner } },
    })
    
    // Check loading state
    expect(wrapper.findComponent(Spinner).exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading coins...')
  })

  it('should render tokens after loading', async () => {
    await nextTick()
    await wrapper.vm.$nextTick()
    const items = wrapper.findAll('div.flex.items-center.gap-3')
    expect(items.length).toBe(tokensMock.length)
    expect(wrapper.text()).toContain('BTC')
    expect(wrapper.text()).toContain('ETH')
  })

  it('should filter tokens by search', async () => {
    await nextTick()
    const input = wrapper.find('input')
    await input.setValue('eth')
    await nextTick()
    expect(wrapper.text()).toContain('ETH')
    expect(wrapper.text()).not.toContain('BTC')
  })

  it('should handle input focus and blur', async () => {
    const input = wrapper.find('input')
    await input.trigger('focus')
    expect(wrapper.vm.isFocused).toBe(true)
    expect(input.attributes('placeholder')).toBe('')
    await input.trigger('blur')
    expect(wrapper.vm.isFocused).toBe(false)
    expect(input.attributes('placeholder')).toBe('Search coin')
  })

  it('should select token and navigate', async () => {
    await nextTick()
    const firstToken = wrapper.findAll('div.flex.items-center.gap-3')[0]
    await firstToken.trigger('click')
    expect(wrapper.vm.selectedToken).toEqual(tokensMock[0])
    expect(mockRouterPush).toHaveBeenCalledWith({
      path: '/deposit/chain',
      query: { token: 'BTC' },
    })
  })

  it('should handle copyToClipboard success', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    vi.spyOn(navigator.clipboard, 'writeText', 'get').mockReturnValue(writeTextMock)

    vi.spyOn(window, 'alert').mockImplementation(() => {})
    wrapper.vm.depositAddress = 'address123'
    await wrapper.vm.copyToClipboard()

    expect(writeTextMock).toHaveBeenCalledWith('address123')
    expect(window.alert).toHaveBeenCalledWith('Deposit address copied!')
  })

  it('should handle copyToClipboard failure', async () => {
    const writeTextMock = vi.fn().mockRejectedValue(new Error('fail'))
    
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      writable: true,
      configurable: true,
    })
    
    vi.spyOn(window, 'alert').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
    
    wrapper.vm.depositAddress = 'address123'
    await wrapper.vm.copyToClipboard()
    
    expect(writeTextMock).toHaveBeenCalledWith('address123')
    expect(window.alert).toHaveBeenCalledWith('Failed to copy deposit address')
    expect(console.error).toHaveBeenCalled()
  })

  it('should handle API error', async () => {
    mockGetBalances.mockRejectedValue(new Error('Failed to load coins'))
    wrapper = mount(Deposit, { global: { stubs: { Spinner } } })
    await nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Failed to load coins')
  })

  it('should interact with Telegram WebApp if exists', async () => {
    // Unmount the wrapper created in beforeEach
    wrapper.unmount()
    
    const mockWebApp = {
      ready: vi.fn(),
      expand: vi.fn(),
      BackButton: { show: vi.fn(), onClick: vi.fn((cb: any) => cb()) },
    }
    
    // Set up Telegram BEFORE mounting
    Object.defineProperty(window, 'Telegram', {
      value: { WebApp: mockWebApp },
      writable: true,
      configurable: true,
    })
    
    // Reset mocks to ensure they resolve properly
    mockGetBalances.mockResolvedValue({ data: { available: {} } })
    mockGetAllTokens.mockResolvedValue(tokensMock)
    
    // Now mount with Telegram already available
    wrapper = mount(Deposit, { global: { stubs: { Spinner } } })
    
    await nextTick()
    await wrapper.vm.$nextTick()
    
    expect(mockWebApp.ready).toHaveBeenCalled()
    expect(mockWebApp.expand).toHaveBeenCalled()
    expect(mockWebApp.BackButton.show).toHaveBeenCalled()
    
    // Clean up
    delete (window as any).Telegram
  })
})