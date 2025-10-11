<template>
  <section class="w-full">
    <!-- Header -->
    <h3 v-if="showHeader" class="text-base font-semibold text-[#9b9b9b] mb-4">
      {{ $t('transactionHistory') }}
    </h3>

    <!-- Loading / Error / Empty states -->
    <div v-if="loading" class="text-center text-[#9b9b9b]">
      {{ $t('loading') }}...
    </div>

    <div v-else-if="error" class="text-center text-red-500">
      {{ error }}
    </div>

    <div
      v-else-if="transactionGroups.length === 0"
      class="text-center text-[#9b9b9b]"
    >
      {{ $t('noTransactions') }}
    </div>

    <!-- Transaction groups -->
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
              <span class="font-medium text-white">
                {{ getTransactionLabel(tx.type) }}
              </span>
              <span class="text-sm text-[#9b9b9b]">
                {{ formatDateTransaction(tx.date) }}
              </span>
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
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { useTransactionApi } from '~/composables/useTransactionsApi'
import { useTransactionsStore } from '~/stores/transactions'

const { t, locale } = useI18n()
const router = useRouter()
const transactionsStore = useTransactionsStore()
const { groupByDate } = useTransactionApi()

const props = defineProps<{
  showHeader?: boolean
  isClickable?: boolean
  userId?: number
}>()

/* ======================
   FETCH & REACTIVE DATA
   ====================== */
onMounted(async () => {
  await transactionsStore.fetchAll()
})

const loading = computed(() => transactionsStore.loading)
const error = computed(() => transactionsStore.error)

const transactionGroups = computed(() => {
  return groupByDate(transactionsStore.transactions)
})

/* ======================
   HELPERS
   ====================== */
function formatAmount(value: number) {
  return Number(value.toFixed(2)).toString()
}

function getTransactionLabel(type: string) {
  const map: Record<string, string> = {
    deposit: t('deposit'),
    withdrawal: t('withdrawal'),
    invoice: t('invoice'),
    check: t('check'),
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

function getTransactionSign(tx: any) {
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

function getTransactionColor(tx: any) {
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

  if (date.toDateString() === now.toDateString()) {
    return `${t('todayAt')} ${String(date.getHours()).padStart(2, '0')}:${String(
      date.getMinutes()
    ).padStart(2, '0')}`
  }

  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) {
    return `${t('yesterdayAt')} ${String(date.getHours()).padStart(2, '0')}:${String(
      date.getMinutes()
    ).padStart(2, '0')}`
  }

  const day = date.getDate()
  const month = date.toLocaleString(locale.value, { month: 'short' })
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day} ${month} at ${hours}:${minutes}`
}

function handleClick(tx: any) {
  if (!props.isClickable) return
  const transactionId = ['check', 'invoice'].includes(tx.type)
    ? tx.publicId
    : tx.id
  router.push(`/history/${transactionId}?type=${tx.type}`)
}
</script>

<style scoped>
/* Optional minor styling improvements */
</style>
