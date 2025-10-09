import { flushPromises, mount, VueWrapper } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import NetworkSelector from '@/pages/deposit/chain.vue'
import Spinner from '@/components/Spinner.vue'
import { useRoute, useRouter } from 'vue-router'
import { useWithdrawalApi } from '@/composables/useWithdrawalApi'

vi.mock('vue-router', () => ({
  useRoute: vi.fn(),
  useRouter: vi.fn(),
}))

vi.mock('@/composables/useWithdrawalApi', () => ({
  useWithdrawalApi: vi.fn(),
}))

describe('NetworkSelector.vue', () => {
  let routerPushMock: vi.Mock
  let routerBackMock: vi.Mock
  let getChainsForTokenMock: vi.Mock
  let wrapper: VueWrapper<any>

  const chainsMock = [
    { id: 1, name: 'eth', fullName: 'Ethereum', imageDataUrl: '/eth.png' },
    { id: 2, name: 'bsc', fullName: 'Binance Smart Chain', imageDataUrl: '' },
  ]

  beforeEach(() => {
    routerPushMock = vi.fn()
    routerBackMock = vi.fn()
    getChainsForTokenMock = vi.fn()
    ;(useRouter as vi.Mock).mockReturnValue({
      push: routerPushMock,
      back: routerBackMock,
    })
    ;(useRoute as vi.Mock).mockReturnValue({
      query: { token: 'USDT' },
    })
    ;(useWithdrawalApi as vi.Mock).mockReturnValue({
      getChainsForToken: getChainsForTokenMock,
    })

    // Мокаем Telegram WebApp
    ;(window as any).Telegram = {
      WebApp: {
        ready: vi.fn(),
        expand: vi.fn(),
        BackButton: {
          show: vi.fn(),
          onClick: vi.fn((cb) => cb()),
        },
      },
    }
  })

  afterEach(() => {
    vi.clearAllMocks()
    if (wrapper) wrapper.unmount()
    delete (window as any).Telegram
  })

  it('should render header correctly', async () => {
    getChainsForTokenMock.mockResolvedValue({ status: 'success', data: [] })
    wrapper = mount(NetworkSelector)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('h2').text()).toBe('CHOOSE NETWORK')
  })

  it('should show loading state initially', async () => {
    getChainsForTokenMock.mockImplementation(
      () => new Promise(() => {}) // never resolves
    )
    wrapper = mount(NetworkSelector)
    expect(wrapper.findComponent(Spinner).exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading networks...')
  })

  it('should show error message if API fails', async () => {
    getChainsForTokenMock.mockResolvedValue({
      status: 'error',
      message: 'API failed',
    })
    wrapper = mount(NetworkSelector)
    await flushPromises()
    expect(wrapper.text()).toContain('API failed')
  })

  it('should show default error message on exception', async () => {
    getChainsForTokenMock.mockRejectedValue(
      new Error('Failed to load networks')
    )
    wrapper = mount(NetworkSelector)
    await flushPromises()
    expect(wrapper.text()).toContain('Failed to load networks')
  })

  it('should render list of chains correctly', async () => {
    getChainsForTokenMock.mockResolvedValue({
      status: 'success',
      data: chainsMock,
    })
    wrapper = mount(NetworkSelector)
    await flushPromises()
    const chainItems = wrapper.findAll('[data-test="chain-item"]')
    expect(wrapper.findAll('img')[0].attributes('src')).toBe('/eth.png')
    expect(wrapper.findAll('img')[1].attributes('src')).toBe(
      '/images/default-chain.png'
    )
  })

  it('should filter chains based on search', async () => {
    getChainsForTokenMock.mockResolvedValue({
      status: 'success',
      data: chainsMock,
    })
    wrapper = mount(NetworkSelector)
    await wrapper.vm.$nextTick()
    wrapper.vm.search = 'eth'
    await wrapper.vm.$nextTick()
    const visibleChains = wrapper.findAll('p.font-semibold')
    expect(visibleChains.length).toBe(1)
    expect(visibleChains[0].text()).toBe('Ethereum')
  })

  it('should navigate to deposit/address on chain click', async () => {
    getChainsForTokenMock.mockResolvedValue({
      status: 'success',
      data: chainsMock,
    })
    wrapper = mount(NetworkSelector)
    await flushPromises()
    await wrapper.findAll('.cursor-pointer')[0].trigger('click')
    expect(routerPushMock).toHaveBeenCalledWith({
      path: '/deposit/address',
      query: { token: 'USDT', chain: 'eth' },
    })
  })

  it('should redirect to /deposit if no token in query', async () => {
    ;(useRoute as vi.Mock).mockReturnValue({ query: {} })
    getChainsForTokenMock.mockResolvedValue({ status: 'success', data: [] })
    wrapper = mount(NetworkSelector)
    await wrapper.vm.$nextTick()
    expect(routerPushMock).toHaveBeenCalledWith('/deposit')
  })

  it('should call Telegram WebApp methods', async () => {
    getChainsForTokenMock.mockResolvedValue({ status: 'success', data: [] })
    wrapper = mount(NetworkSelector)
    await wrapper.vm.$nextTick()
    const WebApp = window.Telegram.WebApp
    expect(WebApp.ready).toHaveBeenCalled()
    expect(WebApp.expand).toHaveBeenCalled()
    expect(WebApp.BackButton.show).toHaveBeenCalled()
    expect(routerBackMock).toHaveBeenCalled() // onClick was triggered
  })
})
