import { mount, flushPromises } from '@vue/test-utils'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import ChooseNetwork from '@/pages/withdraw/chain.vue'
import Spinner from '@/components/Spinner.vue'
import { createRouter, createWebHistory } from 'vue-router'

// Declare mocks here
const mockGetChainsForToken = vi.fn()
const mockGetBalances = vi.fn()
const mockGetAllTokens = vi.fn()

vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: { apiBase: 'https://api.test', botSecret: 'secret' },
  }),
  useState: (key: string, init: () => any) => ({ value: init() }),
}))

vi.mock('@/composables/useWithdrawalApi', () => ({
  useWithdrawalApi: () => ({
    getChainsForToken: mockGetChainsForToken,
  }),
}))
vi.mock('@/composables/useBalanceApi', () => ({
  useBalanceApi: () => ({
    getBalances: mockGetBalances,
  }),
}))
vi.mock('@/composables/useTokenApi', () => ({
  useTokenApi: () => ({
    getAllTokens: mockGetAllTokens,
  }),
}))

describe('ChooseNetwork.vue', () => {
  let router: any

  beforeEach(() => {
    router = createRouter({
      history: createWebHistory(),
      routes: [
        { path: '/withdraw', component: { template: '<div>withdraw</div>' } },
        {
          path: '/withdraw/address',
          component: { template: '<div>address</div>' },
        },
        {
          path: '/withdraw/not-enough-balance',
          component: { template: '<div>not enough</div>' },
        },
      ],
    })
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const mountComponent = (
    routeQuery: Record<string, string> = { token: 'BTC' }
  ) =>
    mount(ChooseNetwork, {
      global: {
        plugins: [router],
        mocks: {
          $route: { query: routeQuery },
        },
      },
    })

  it('should render loading state initially', async () => {
    mockGetAllTokens.mockResolvedValue([])
    mockGetBalances.mockResolvedValue({
      status: 'success',
      data: { available: { BTC: 0 } },
    })
    mockGetChainsForToken.mockResolvedValue({ status: 'success', data: [] })

    router.push({ path: '/', query: { token: 'BTC' } })
    await router.isReady()

    const wrapper = mountComponent()
    expect(wrapper.findComponent(Spinner).exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading networks...')
  })

  it('should redirect if no token query provided', async () => {
    router.push('/')
    await router.isReady()

    const pushSpy = vi.spyOn(router, 'push')
    mountComponent({})
    await flushPromises()
    expect(pushSpy).toHaveBeenCalledWith('/withdraw')
  })

  it('should render error state if API fails', async () => {
    mockGetAllTokens.mockResolvedValue([{ symbol: 'BTC', minWithdrawal: 0 }])
    mockGetBalances.mockResolvedValue({
      status: 'success',
      data: { available: {} },
    })
    mockGetChainsForToken.mockResolvedValue({
      status: 'error',
      message: 'Failed to fetch chains',
    })

    router.push({ path: '/', query: { token: 'BTC' } })
    await router.isReady()

    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.text()).toContain('Failed to fetch chains')
  })

  it('should render chains when API succeeds', async () => {
    mockGetAllTokens.mockResolvedValue([{ symbol: 'BTC', minWithdrawal: 0.1 }])
    mockGetBalances.mockResolvedValue({
      status: 'success',
      data: { available: { BTC: 1 } },
    })
    mockGetChainsForToken.mockResolvedValue({
      status: 'success',
      data: [
        {
          id: 1,
          name: 'Bitcoin',
          fullName: 'Bitcoin Mainnet',
          imageDataUrl: '',
        },
      ],
    })

    router.push({ path: '/', query: { token: 'BTC' } })
    await router.isReady()

    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.text()).toContain('Bitcoin Mainnet')
    expect(wrapper.find('img').attributes('alt')).toBe('Bitcoin')
  })

  it('should filter chains by search', async () => {
    mockGetAllTokens.mockResolvedValue([{ symbol: 'BTC', minWithdrawal: 0 }])
    mockGetBalances.mockResolvedValue({
      status: 'success',
      data: { available: { BTC: 1 } },
    })
    mockGetChainsForToken.mockResolvedValue({
      status: 'success',
      data: [
        { id: 1, name: 'Bitcoin', fullName: 'Bitcoin Mainnet' },
        { id: 2, name: 'Ethereum', fullName: 'Ethereum Mainnet' },
      ],
    })

    router.push({ path: '/', query: { token: 'BTC' } })
    await router.isReady()

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.search = 'eth'
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Ethereum Mainnet')
    expect(wrapper.text()).not.toContain('Bitcoin Mainnet')
  })

  it('should navigate to not-enough-balance if balance < minWithdrawal', async () => {
    mockGetAllTokens.mockResolvedValue([{ symbol: 'BTC', minWithdrawal: 2 }])
    mockGetBalances.mockResolvedValue({
      status: 'success',
      data: { available: { BTC: 1 } },
    })
    mockGetChainsForToken.mockResolvedValue({
      status: 'success',
      data: [{ id: 1, name: 'Bitcoin', fullName: 'Bitcoin Mainnet' }],
    })

    router.push({ path: '/', query: { token: 'BTC' } })
    await router.isReady()

    const pushSpy = vi.spyOn(router, 'push')
    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('.cursor-pointer').trigger('click')

    expect(pushSpy).toHaveBeenCalledWith({
      path: '/withdraw/not-enough-balance',
      query: { token: 'BTC', chain: 'Bitcoin' },
    })
  })

  it('should navigate to address page if balance >= minWithdrawal', async () => {
    mockGetAllTokens.mockResolvedValue([{ symbol: 'BTC', minWithdrawal: 0.5 }])
    mockGetBalances.mockResolvedValue({
      status: 'success',
      data: { available: { BTC: 1 } },
    })
    mockGetChainsForToken.mockResolvedValue({
      status: 'success',
      data: [{ id: 1, name: 'Bitcoin', fullName: 'Bitcoin Mainnet' }],
    })

    router.push({ path: '/', query: { token: 'BTC' } })
    await router.isReady()

    const pushSpy = vi.spyOn(router, 'push')
    const wrapper = mountComponent()
    await flushPromises()

    await wrapper.find('.cursor-pointer').trigger('click')

    expect(pushSpy).toHaveBeenCalledWith({
      path: '/withdraw/address',
      query: { token: 'BTC', chain: 'Bitcoin' },
    })
  })

  it('should call Telegram WebApp methods if available', async () => {
    const expand = vi.fn()
    const ready = vi.fn()
    const show = vi.fn()
    const onClick = vi.fn()

    // @ts-expect-error - mocking global
    global.window.Telegram = {
      WebApp: {
        expand,
        ready,
        BackButton: { show, onClick },
      },
    }

    mockGetAllTokens.mockResolvedValue([{ symbol: 'BTC', minWithdrawal: 0 }])
    mockGetBalances.mockResolvedValue({
      status: 'success',
      data: { available: { BTC: 1 } },
    })
    mockGetChainsForToken.mockResolvedValue({ status: 'success', data: [] })

    router.push({ path: '/', query: { token: 'BTC' } })
    await router.isReady()

    mountComponent()
    await flushPromises()

    expect(expand).toHaveBeenCalled()
    expect(ready).toHaveBeenCalled()
    expect(show).toHaveBeenCalled()
    expect(onClick).toHaveBeenCalled()
  })
})
