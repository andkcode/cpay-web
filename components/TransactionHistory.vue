<template>
  <section class="w-full">
    <h3 v-if="showHeader" class="text-base font-semibold text-[#9b9b9b] mb-4">
      {{ $t('transactionHistory') }}
    </h3>

    <div
      v-if="transactionGroups.length === 0"
      class="text-center text-[#9b9b9b]"
    >
      {{ $t('noTransactions') }}
    </div>

    <div v-else>
      <div v-for="group in transactionGroups" :key="group.date" class="mb-6">
        <h3 class="text-base font-semibold text-[#9b9b9b] mb-2">
          {{ group.displayDate }}
        </h3>

        <div
          v-for="tx in group.transactions"
          :key="tx.id"
          :class="[
            'flex items-center w-full',
            isClickable ? 'cursor-pointer group' : '',
          ]"
          @click="handleClick(tx)"
        >
          <!-- Transaction Icon -->
          <span
            class="w-10.5 h-10.5 rounded-full flex items-center justify-center mr-3"
            :class="tx.status === 'pending' ? 'bg-yellow-600' : 'bg-blue-800'"
          >
            <UIcon
              :name="getTransactionIcon(tx.type)"
              class="w-6 h-6 text-white"
            />
          </span>

          <!-- Transaction Details -->
          <div
            class="flex flex-1 items-center justify-between py-3 border-b group-hover:border-blue-700 transition-colors duration-200 border-[#313131]"
          >
            <div class="flex flex-col">
              <span class="font-medium text-white">{{
                getTransactionLabel(tx.type)
              }}</span>
              <span class="text-sm text-[#9b9b9b]">{{
                formatDateTransaction(tx.date)
              }}</span>
            </div>

            <div class="flex flex-col items-end">
              <span :class="getTransactionColor(tx)" class="font-medium">
                {{ getTransactionSign(tx) }}{{ tx.amount }} {{ tx.token }}
              </span>
              <span class="text-sm text-[#9b9b9b]">
                ${{ formatAmount(tx.amount * (tx.tokenPrice || 0)) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTransactionGroups } from '../composables/useTransactionGroupsApi'
import { useRouter } from 'vue-router'

  const { locale, t } = useI18n()
  const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1)

interface TransactionUI {
  id: number | string
  publicId?: string
  amount: number
  token: string
  tokenPrice?: number
  date: string
  status: string
  address: string
  type: 'deposit' | 'withdrawal' | 'invoice' | 'check'
  creatorTelegramId?: number
  activatedByTelegramId?: number
}

const props = defineProps<{
  transactions: TransactionUI[]
  userId: number
  showHeader?: boolean
  isClickable?: boolean
}>()

const router = useRouter()
const { groupByDate } = useTransactionGroups()
const transactionGroups = computed(() => groupByDate(props.transactions))

// Reuse your existing helper functions
function formatAmount(value: number) {
  return Number(value.toFixed(2)).toString()
}

function getTransactionLabel(type: string) {
  const map: Record<string, string> = {
    deposit: $t('deposit'),
    withdrawal: $t('withdrawal'),
    invoice: $t('invoice'),
    check: $t('check'),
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

function getTransactionSign(tx: TransactionUI) {
  switch (tx.type) {
    case 'deposit':
      return '+'
    case 'withdrawal':
      return '-'
    case 'check':
      return Number(tx.creatorTelegramId) === props.userId ? '-' : '+'
    case 'invoice':
      return Number(tx.creatorTelegramId) === props.userId ? '+' : '-'
    default:
      return ''
  }
}

function getTransactionColor(tx: TransactionUI) {
  if (tx.type === 'deposit') return 'text-green-500'
  if (tx.type === 'withdrawal') return 'text-white'
  if (tx.type === 'check')
    return Number(tx.creatorTelegramId) === props.userId
      ? 'text-white'
      : 'text-green-500'
  if (tx.type === 'invoice')
    return Number(tx.creatorTelegramId) === props.userId
      ? 'text-green-500'
      : 'text-white'
  return 'text-white'
}

function formatDateTransaction(dateString: string) {
  const date = new Date(dateString)
  const now = new Date()

  // Check if today
  if (date.toDateString() === now.toDateString()) {
    return `${$t('todayAt')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  // Check if yesterday
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) {
    return `${$t('yesterdayAt')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  // For older dates
  const day = date.getDate()
  const month = date.toLocaleString(locale.value, { month: 'short' })
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day} ${month} at ${hours}:${minutes}`
}

function handleClick(tx: TransactionUI) {
  if (!props.isClickable) return

  const transactionId = ['check', 'invoice'].includes(tx.type)
    ? tx.publicId
    : tx.id
  router.push(`/history/${transactionId}?type=${tx.type}`)
}
</script>
