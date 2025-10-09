// tests/components/TransactionHistory.spec.ts
import { mount } from '@vue/test-utils'
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import TransactionHistory from '../components/TransactionHistory.vue'
import * as RouterModule from 'vue-router'
import * as TransactionGroupsModule from '../composables/useTransactionGroupsApi'

vi.mock('vue-router', () => ({
  useRouter: vi.fn(),
}))

vi.mock('~/composables/useTransactionGroups')

describe('TransactionHistory.vue', () => {
  const pushMock = vi.fn()

  beforeEach(() => {
    vi.setSystemTime(new Date('2025-10-01T12:00:00Z'))
    ;(RouterModule.useRouter as unknown as vi.Mock).mockReturnValue({
      push: pushMock,
    })

    vi.spyOn(TransactionGroupsModule, 'useTransactionGroups').mockReturnValue({
      groupByDate: vi.fn((transactions) => {
        const groups = transactions.reduce((acc: any[], tx: any) => {
          const dateKey = tx.date.split('T')[0]
          let group = acc.find((g) => g.date === dateKey)
          if (!group) {
            group = { date: dateKey, displayDate: dateKey, transactions: [] }
            acc.push(group)
          }
          group.transactions.push(tx)
          return acc
        }, [])
        return groups
      }),
    })
  })

  afterEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('should render header when showHeader=true', () => {
    const wrapper = mount(TransactionHistory, {
      props: {
        transactions: [],
        userId: 1,
        showHeader: true,
      },
    })

    expect(wrapper.find('h3').text()).toContain('TRANSACTION HISTORY')
  })

  it('should show empty state when no transactions', () => {
    const wrapper = mount(TransactionHistory, {
      props: {
        transactions: [],
        userId: 1,
      },
    })

    expect(wrapper.text()).toContain('No transactions found')
  })

  it('should group and render transactions correctly', () => {
    const wrapper = mount(TransactionHistory, {
      props: {
        transactions: [
          {
            id: 1,
            amount: 100,
            token: 'ETH',
            tokenPrice: 2000,
            date: '2025-10-01T10:00:00Z',
            status: 'pending',
            address: '0x1',
            type: 'deposit',
          },
          {
            id: 2,
            amount: 50,
            token: 'BTC',
            tokenPrice: 30000,
            date: '2025-09-30T09:00:00Z',
            status: 'done',
            address: '0x2',
            type: 'withdrawal',
          },
        ],
        userId: 1,
      },
    })

    const groups = wrapper.findAll('h3.text-base')
    expect(groups).toHaveLength(2)
    expect(wrapper.text()).toContain('Deposit')
    expect(wrapper.text()).toContain('Withdraw')
    expect(wrapper.text()).toContain('$200000') // 100 * 2000
    expect(wrapper.text()).toContain('$1500000') // 50 * 30000
  })

  it('should format date as "Today" and "Yesterday" correctly', () => {
    const wrapper = mount(TransactionHistory, {
      props: {
        transactions: [
          {
            id: 1,
            amount: 10,
            token: 'ETH',
            date: '2025-10-01T11:00:00Z', // today
            status: 'done',
            address: '0x1',
            type: 'deposit',
          },
          {
            id: 2,
            amount: 20,
            token: 'BTC',
            date: '2025-09-30T11:30:00Z', // yesterday
            status: 'done',
            address: '0x2',
            type: 'deposit',
          },
          {
            id: 3,
            amount: 30,
            token: 'BTC',
            date: '2025-09-29T08:15:00Z', // older
            status: 'done',
            address: '0x3',
            type: 'deposit',
          },
        ],
        userId: 1,
      },
    })

    const text = wrapper.text()
    expect(text).toContain('Today at 13:00')
    expect(text).toContain('Yesterday at 13:30')
    expect(text).toContain('29 Sep at 10:15')
  })

  it('should apply correct sign and color based on transaction type', () => {
    const transactions = [
      {
        id: 1,
        amount: 10,
        token: 'ETH',
        date: '2025-10-01T10:00:00Z',
        status: 'done',
        address: '0x',
        type: 'deposit',
      },
      {
        id: 2,
        amount: 10,
        token: 'ETH',
        date: '2025-10-01T10:00:00Z',
        status: 'done',
        address: '0x',
        type: 'withdrawal',
      },
      {
        id: 3,
        amount: 10,
        token: 'ETH',
        date: '2025-10-01T10:00:00Z',
        status: 'done',
        address: '0x',
        type: 'check',
        creatorTelegramId: 999,
      },
      {
        id: 4,
        amount: 10,
        token: 'ETH',
        date: '2025-10-01T10:00:00Z',
        status: 'done',
        address: '0x',
        type: 'invoice',
        creatorTelegramId: 1,
      },
    ]

    const wrapper = mount(TransactionHistory, {
      props: {
        transactions,
        userId: 1,
      },
    })

    const amounts = wrapper.findAll('.flex-col.items-end .font-medium')
    expect(amounts[0].text()).toContain('+') // deposit
    expect(amounts[1].text()).toContain('-') // withdrawal
    expect(amounts[2].text()).toContain('+') // check received
    expect(amounts[3].text()).toContain('+') // invoice created by user
  })

  it('should handle clicks and navigate to correct route when clickable', async () => {
    const tx = {
      id: 123,
      publicId: 'pub-xyz',
      amount: 5,
      token: 'ETH',
      date: '2025-10-01T10:00:00Z',
      status: 'done',
      address: '0x',
      type: 'invoice',
    }

    const wrapper = mount(TransactionHistory, {
      props: {
        transactions: [tx],
        userId: 1,
        isClickable: true,
      },
    })

    await wrapper.find('.cursor-pointer').trigger('click')
    expect(pushMock).toHaveBeenCalledWith(
      `/history/${tx.publicId}?type=invoice`
    )
  })

  it('should not navigate when isClickable=false', async () => {
    const tx = {
      id: 123,
      amount: 5,
      token: 'ETH',
      date: '2025-10-01T10:00:00Z',
      status: 'done',
      address: '0x',
      type: 'deposit',
    }

    const wrapper = mount(TransactionHistory, {
      props: {
        transactions: [tx],
        userId: 1,
        isClickable: false,
      },
    })

    await wrapper.find('.flex.items-center.w-full').trigger('click')
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('should handle unknown transaction type gracefully', () => {
    const tx = {
      id: 1,
      amount: 10,
      token: 'ETH',
      date: '2025-10-01T10:00:00Z',
      status: 'done',
      address: '0x',
      type: 'unknown-type' as any,
    }

    const wrapper = mount(TransactionHistory, {
      props: {
        transactions: [tx],
        userId: 1,
      },
    })

    expect(wrapper.text()).toContain('unknown-type')
  })

  it('should handle missing tokenPrice without crashing', () => {
    const tx = {
      id: 1,
      amount: 10,
      token: 'ETH',
      date: '2025-10-01T10:00:00Z',
      status: 'done',
      address: '0x',
      type: 'deposit',
    }

    const wrapper = mount(TransactionHistory, {
      props: {
        transactions: [tx],
        userId: 1,
      },
    })

    expect(wrapper.text()).toContain('$0')
  })
})
