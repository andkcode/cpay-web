// WithdrawDetails.spec.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import WithdrawDetails from '@/pages/withdraw/address.vue'
import type { Router } from 'vue-router'
import * as validators from '@/utils/validators'
import flushPromises from 'flush-promises'

// Mock composables and utilities
const mockGetAllTokens = vi.fn()
const mockGetChainsForToken = vi.fn()
const mockGetBalances = vi.fn()

vi.mock('@/composables/useTokenApi', () => ({
  useTokenApi: () => ({
    getAllTokens: mockGetAllTokens,
    getChainsForToken: mockGetChainsForToken,
  }),
}))

vi.mock('@/composables/useBalanceApi', () => ({
  useBalanceApi: () => ({
    getBalances: mockGetBalances,
  }),
}))

vi.mock('@/composables/useWithdrawalApi', () => ({
  useWithdrawalApi: () => ({
    createWithdrawal: vi.fn(),
  }),
}))

// Mock validator
vi.mock('@/utils/validators', () => ({
  validateAddress: vi.fn(),
}))

// Mock router composables
const pushSpy = vi.fn()
const mockRoute = {
  query: {
    token: 'ABC',
    chain: 'TON',
  },
}
vi.mock('vue-router', async () => {
  const actual = await vi.importActual<any>('vue-router')
  return {
    ...actual,
    useRoute: () => mockRoute,
    useRouter: () =>
      ({
        push: pushSpy,
      } as unknown as Router),
  }
})

// Stub child components used in template
const globalStubs = {
  Spinner: {
    template: '<div data-test="spinner">spinner</div>',
  },
  UButton: {
    props: ['to', 'type'],
    template: `<button data-test="ubutton" @click="$emit('click')"><slot /></button>`,
  },
  UIcon: {
    props: ['name', 'class'],
    template: '<i data-test="uicon" />',
  },
}

describe('WithdrawDetails.vue', () => {
  let wrapper: VueWrapper<any>

    beforeEach(() => {
    vi.clearAllMocks()

    mockGetAllTokens.mockResolvedValue([
        {
        symbol: 'ABC',
        price: 2,
        imageDataUrl: 'token.png',
        withdrawalFee: 1,
        minWithdrawal: 0.5,
        name: 'Token ABC',
        },
    ])
    mockGetChainsForToken.mockResolvedValue([
        {
        name: 'TON',
        fullName: 'The Open Network',
        imageDataUrl: 'chain.png',
        },
    ])
    mockGetBalances.mockResolvedValue({
        status: 'success',
        data: { available: { ABC: 10 } },
    })

    // сразу задаём дефолт для валидатора
    vi.mocked(validators).validateAddress.mockReturnValue(true)
    })

  afterEach(() => {
    if (wrapper) wrapper.unmount()
  })

  it('should render loading state initially and then main content after onMounted completes', async () => {
    wrapper = mount(WithdrawDetails, {
      global: { stubs: globalStubs },
    })

    // Initially loading spinner should be present (template renders loading before onMounted finishes)
    expect(wrapper.find('[data-test="spinner"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Loading details...')

    // allow onMounted async actions to resolve
    await Promise.resolve()
    await Promise.resolve()
    await flushPromises()

    // After data loads, spinner should be gone and token name & balance rendered
    expect(wrapper.find('[data-test="spinner"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Token ABC')
    expect(wrapper.text()).toContain('10 ABC')
    // formatted USD value uses tokenPrice 2 => 10*2 = 20
    expect(wrapper.text()).toContain('$20')
  })

  it('should redirect to /withdraw when route query misses token or chain', async () => {
    // simulate missing token/chain
    // override mockRoute
    ;(mockRoute as any).query = {}
    wrapper = mount(WithdrawDetails, { global: { stubs: globalStubs } })

    // wait for onMounted microtasks
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()

    expect(pushSpy).toHaveBeenCalledWith('/withdraw')
    // restore route query for other tests
    mockRoute.query = { token: 'ABC', chain: 'TON' }
  })

    it('confirmWithdrawal should navigate to confirm page with correct query', async () => {
    wrapper = mount(WithdrawDetails, { global: { stubs: globalStubs } })

    await Promise.resolve()
    await Promise.resolve()
    await nextTick()

    const vm = wrapper.vm as any

    // set required fields (через vm, не setData!)
    vm.withdrawAmount = '5'
    vm.toAddress = 'some-address'
    await nextTick()

    // computed isValid должно быть true
    expect(vm.isValid).toBe(true)

    // находим Continue кнопку
    const btn = wrapper.findAll('button').find((b) => b.text() === 'Continue')
    expect(btn).toBeTruthy()

    await btn!.trigger('click')

    expect(pushSpy).toHaveBeenCalledWith({
        path: '/withdraw/confirm',
        query: {
        token: 'ABC',
        chain: 'TON',
        amount: '5',
        address: 'some-address',
        },
    })
    })


    it('validateAddressInput should set addressError for empty and invalid addresses', async () => {
    wrapper = mount(WithdrawDetails, { global: { stubs: globalStubs } })
    await Promise.resolve()
    await Promise.resolve()
    await nextTick()

    const vm = wrapper.vm as any

    // Case: empty
    vm.toAddress = ''
    vm.validateAddressInput()
    expect(vm.addressError).toBe('Address is required')

    // Case: invalid format
    vm.toAddress = 'bad'
    validators.validateAddress.mockReturnValue(false)
    vm.validateAddressInput()
    expect(vm.addressError).toBe('Wrong address format')

    // Case: valid
    vm.toAddress = 'valid'
    validators.validateAddress.mockReturnValue(true)
    vm.validateAddressInput()
    expect(vm.addressError).toBe('')
    })


    it('validateAmount should handle NaN, min, and max validations and success', async () => {
    wrapper = mount(WithdrawDetails, { global: { stubs: globalStubs } })

    await Promise.resolve()
    await Promise.resolve()
    await nextTick()

    const vm = wrapper.vm as any

    // NaN
    vm.withdrawAmount = 'not-a-number'
    vm.validateAmount()
    expect(vm.amountError).toBe('Please enter a valid number')

    // Below min
    vm.withdrawAmount = '0.1'
    vm.validateAmount()
    expect(vm.amountError).toBe(`Min. amount ${vm.minWithdrawal} ${vm.token}`)

    // Above balance
    vm.withdrawAmount = '100'
    vm.validateAmount()
    expect(vm.amountError).toContain('Max. amount is')
    expect(vm.amountError).toContain(vm.token)

    // Valid amount
    vm.withdrawAmount = '5'
    vm.validateAmount()
    expect(vm.amountError).toBe('')
    })


  it('Max button sets withdrawAmount to balance', async () => {
    wrapper = mount(WithdrawDetails, { global: { stubs: globalStubs } })

    await Promise.resolve()
    await Promise.resolve()
    await flushPromises()

    // Find Max button inside the template (UButton stub emits click)
    const maxButton = wrapper.findAll('button').find((b) =>
      b.text().includes('Max')
    )

    expect(maxButton).toBeTruthy()
    await maxButton!.trigger('click')

    const vm = wrapper.vm as any
    // withdrawAmount should be set to balance.toString()
    expect(vm.withdrawAmount).toBe(String(vm.balance))
  })

  //TODO: ADD FUNCTIONALITY FOR ADDING NEW COMMENT TO WITHDRAW FOR TON 

  it.skip('Add comment toggles toggleComment and renders extra input', async () => {
    wrapper = mount(WithdrawDetails, { global: { stubs: globalStubs } })

    await flushPromises()
    await nextTick()

    // + Add comment button visible

    const addBtn = wrapper.findAll('button').find((b) =>
      b.text().includes('+ Add comment')
    )
    expect(addBtn).toBeTruthy()

    await addBtn!.trigger('click')
    await nextTick()
    console.error(wrapper.find('input[placeholder="Address"]').exists())

    // Проверяем, что появилось поле ввода
    expect(wrapper.find('input[placeholder="Address"]').exists()).toBe(true)
  })


  it('handles fetch balances failure by setting errorMessage', async () => {
    // make balances fail
    mockGetBalances.mockResolvedValue({ status: 'error' })
    wrapper = mount(WithdrawDetails, { global: { stubs: globalStubs } })

    await Promise.resolve()
    await Promise.resolve()
    await flushPromises()

    const vm = wrapper.vm as any
    expect(vm.errorMessage).toBe('Failed to fetch balances')
    expect(wrapper.text()).toContain('Failed to fetch balances')
  })

  it('handles general fetch error by setting errorMessage', async () => {
    // throw inside composable
    mockGetAllTokens.mockRejectedValue(new Error('boom'))
    wrapper = mount(WithdrawDetails, { global: { stubs: globalStubs } })

    await Promise.resolve()
    await Promise.resolve()
    await nextTick()

    const vm = wrapper.vm as any
    expect(vm.errorMessage).toBe('Failed to fetch data')
    expect(wrapper.text()).toContain('Failed to fetch data')
  })
})
