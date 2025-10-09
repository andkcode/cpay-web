<template>
  <div class="flex flex-col items-center justify-center w-full mt-4">
    <section
      class="flex flex-col items-center justify-center text-center w-full"
    >
      <h2
        class="text-base font-semibold uppercase self-start text-[#9b9b9b] mb-4"
      >
        {{ $t('transactionHistory') }}
      </h2>
    </section>

    <section class="flex flex-col w-full">
      <div v-if="loading" class="flex flex-col items-center justify-center">
        <Spinner />
        <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
      </div>

      <div v-else-if="error" class="text-red-500 text-center my-4">
        {{ error }}
      </div>

      <TransactionHistory
        v-else
        :transactions="history"
        :userId="userId"
        :isClickable="true"
        :showHeader="false"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useDepositHistoryApi } from '@/composables/useDepositHistoryApi'
import { useInvoiceApi } from '@/composables/useInvoiceApi'
import { useCheckApi } from '@/composables/useCheckApi'
import { useRouter, useRoute } from 'vue-router'
import { useTransactionGroups } from '@/composables/useTransactionGroupsApi'
import { useTokenApi } from '@/composables/useTokenApi'
import Spinner from '@/components/Spinner.vue'
import TransactionHistory from '@/components/TransactionHistory.vue'

interface TransactionGroup {
  id: number | string
  publicId?: string // Add this line
  amount: number
  token: string
  tokenPrice?: number
  usdAmount?: number
  date: string
  status: string
  address: string
  type: 'deposit' | 'withdrawal' | 'invoice' | 'check'
  typeIcon: string
  creatorTelegramId?: number
  activatedByTelegramId?: number
}

const history = ref<TransactionGroup[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const telegramUser = ref<any>(
  JSON.parse(localStorage.getItem('telegramUser') || 'null')
)

const { getUserDeposits, getUserWithdrawals } = useDepositHistoryApi()
const { getUserInvoices } = useInvoiceApi()
const { getUserChecks } = useCheckApi()
const { groupByDate } = useTransactionGroups()
const { getAllTokens } = useTokenApi()

const route = useRoute()
const router = useRouter()
const userId = Number(telegramUser.value?.id)

const transactionGroups = computed(() => groupByDate(history.value))

declare global {
  interface Window {
    Telegram: any
  }
}

onMounted(() => {
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => {
      const token = route.query.token || ''
      router.push(`/`)
    })
  }
})

function formatAmount(value: number) {
  return Number(value.toFixed(2))
}

function getTransactionLabel(type: string) {
  const map: Record<string, string> = {
    deposit: 'Deposit',
    withdrawal: 'Withdraw',
    invoice: 'Invoice',
    check: 'Check',
  }
  return map[type] || type
}

function getTransactionIcon(type: string) {
  const map: Record<string, string> = {
    deposit: 'radix-icons:arrow-bottom-left',
    withdrawal: 'radix-icons:arrow-top-right',
    invoice: 'bitcoin-icons:send-filled',
    check: 'bitcoin-icons:receive-filled',
  }
  return map[type] || ''
}

function getTransactionSign(tx: TransactionGroup) {
  switch (tx.type) {
    case 'deposit':
      return '+'
    case 'withdrawal':
      return '-'
    case 'check':
      return Number(tx.creatorTelegramId) === userId ? '-' : '+'
    case 'invoice':
      return Number(tx.creatorTelegramId) === userId ? '+' : '-'
    default:
      return ''
  }
}

function getTransactionColor(tx: TransactionGroup) {
  if (tx.type === 'deposit') return 'text-green-500'
  if (tx.type === 'withdrawal') return 'text-white'
  if (tx.type === 'check')
    return Number(tx.creatorTelegramId) === userId
      ? 'text-white'
      : 'text-green-500'
  if (tx.type === 'invoice')
    return Number(tx.creatorTelegramId) === userId
      ? 'text-green-500'
      : 'text-white'
  return 'text-white'
}

function formatDateTransaction(dateString: string) {
  const date = new Date(dateString)
  const day = date.getDate()
  const month = date.toLocaleString('en-US', { month: 'short' })
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day} ${month} at ${hours}:${minutes}`
}

function getTransactionLink(tx: TransactionGroup) {
  // Use publicId for checks and invoices, regular id for others
  const transactionId = ['check', 'invoice'].includes(tx.type)
    ? tx.publicId
    : tx.id
  return `/history/${transactionId}?type=${tx.type}`
}

async function fetchHistory() {
  loading.value = true
  error.value = null
  try {
    const [depositsResp, withdrawalsResp, invoicesResp, checksResp, tokens] =
      await Promise.all([
        getUserDeposits(),
        getUserWithdrawals(),
        getUserInvoices(),
        getUserChecks(),
        getAllTokens(),
      ])

    if (depositsResp.status !== 'success') throw new Error(depositsResp.message)
    if (withdrawalsResp.status !== 'success')
      throw new Error(withdrawalsResp.message)
    if (invoicesResp.status !== 'success') throw new Error(invoicesResp.message)
    if (checksResp.status !== 'success') throw new Error(checksResp.message)

    const getPrice = (token: string) =>
      tokens.find((t) => t.symbol === token)?.price || 0

    const mapTransaction = (
      tx: any,
      type: TransactionGroup['type']
    ): TransactionGroup => ({
      id: tx.id || 0,
      publicId: tx.publicId, // Add this line
      amount: tx.amount || 0,
      token: tx.token || tx.tokenSymbol,
      tokenPrice: getPrice(tx.token || tx.tokenSymbol),
      date: tx.createdAt || new Date().toISOString(),
      status: (tx.status || 'unknown').toLowerCase(),
      address:
        tx.depositAddress ||
        tx.destinationAddress ||
        tx.activatedByUsername ||
        '',
      type,
      typeIcon: '',
      creatorTelegramId: tx.creatorTelegramId,
      activatedByTelegramId: tx.activatedByTelegramId,
    })

    history.value = [
      ...depositsResp.data.map((d) => mapTransaction(d, 'deposit')),
      ...withdrawalsResp.data.map((w) => mapTransaction(w, 'withdrawal')),
      ...invoicesResp.data.map((inv) => mapTransaction(inv, 'invoice')),
      ...checksResp.data.map((ch) => mapTransaction(ch, 'check')),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  } catch (err: any) {
    console.error(err)
    error.value = err.message || 'Error fetching transactions'
  } finally {
    loading.value = false
  }
}

onMounted(fetchHistory)
</script>
