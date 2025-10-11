<template>
  <div class="flex flex-col items-center justify-center w-full mt-4">
    <!-- Loading State -->
    <div v-if="loading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <template v-else-if="token">
      <!-- Token Icon & Balance -->
      <section class="flex flex-col items-center space-y-3 justify-center w-full">
        <!-- Token Icon -->
        <div class="w-20 h-20 rounded-full bg-white flex self-center justify-self-center overflow-hidden">
          <img :src="token.imageDataUrl" :alt="token.symbol" class="w-20 h-20" />
        </div>

        <!-- Balance -->
        <div class="relative flex flex-col items-center justify-center text-center space-y-1.5 w-full">
          <h1>{{ $t('your') }} {{ token.name }} {{ $t('balance') }}</h1>
          <!-- USD Balance -->
          <div class="relative flex-col space-y-1 flex items-center justify-center">
            <h1 class="text-3xl font-bold text-white relative">
              {{ showBalance ? '$' + formatAmount(balance * (token.price || 0)) : hidedBalance }}
            </h1>

            <!-- Eye Button -->
            <UButton
              size="xl"
              :icon="showBalance ? 'famicons:eye' : 'famicons:eye-off'"
              @click="toggleShowBalance"
              class="absolute cursor-pointer right-[-2.5rem] top-[-0.1rem] text-[#9b9b9b] bg-transparent hover:bg-transparent active:bg-transparent"
            />
            <!-- Token Balance -->
            <h2 class="text-[#9b9b9b] relative z-10">
              {{ showBalance ? '$' + formatBalance(balance) + ' ' + token.symbol : hidedBalance }}
            </h2>
          </div>
        </div>
      </section>

      <!-- Action Buttons -->
      <section class="flex justify-center items-center w-full mt-4 mb-4 space-x-8">
        <button class="cursor-pointer flex flex-col items-center justify-center">
          <UButton
            @click="handleDepositClick"
            icon="ic:round-call-received"
            class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 p-2 cursor-pointer text-white rounded-full transition-colors duration-200"
          />
          <p class="mt-1 text-white font-semibold text-sm">{{ $t('deposit') }}</p>
        </button>

        <button class="cursor-pointer flex flex-col items-center justify-center">
          <UButton
            icon="ic:round-call-made"
            @click="handleWithdrawClick"
            class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 p-2 cursor-pointer text-white rounded-full transition-colors duration-200"
          />
          <p class="mt-1 text-white font-semibold text-sm">{{ $t('withdraw') }}</p>
        </button>
      </section>

      <!-- Transaction History -->
      <TransactionHistory
        :transactions="transactions"
        :userId="userId"
        :showHeader="false"
        :isClickable="true"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTokenApi } from '~/composables/useTokenApi'
import { useBalanceApi } from '~/composables/useBalanceApi'
import { useDepositHistoryApi } from '~/composables/useDepositHistoryApi'
import { useInvoiceApi } from '~/composables/useInvoiceApi'
import { useCheckApi } from '~/composables/useCheckApi'
import { useTransactionApi } from '~/composables/useTransactionApi'

import Spinner from '@/components/Spinner.vue'
import TransactionHistory from '@/components/TransactionHistory.vue'

interface TransactionUI {
  id: number | string
  amount: number
  token: string
  tokenId: number
  usdAmount?: number
  date: string
  status: string
  address: string
  type: 'deposit' | 'withdrawal' | 'invoice' | 'check'
  creatorTelegramId?: number
  activatedByTelegramId?: number
}

const route = useRoute()
const router = useRouter()
const showBalance = ref(true)
const hidedBalance = '•••'
const loading = ref(true)
const token = ref<any>(null)
const balance = ref(0)
const transactions = ref<TransactionUI[]>([])
const telegramUser = ref<any>(JSON.parse(localStorage.getItem('telegramUser') || 'null'))
const userId = telegramUser.value?.id || 0

function toggleShowBalance() {
  showBalance.value = !showBalance.value
}

const { getTokenById } = useTokenApi()
const { getBalances } = useBalanceApi()
const { getUserDeposits, getUserWithdrawals } = useDepositHistoryApi()
const { getUser: getUserInvoices } = useInvoiceApi()
const { getUser: getUserChecks } = useCheckApi()
const { groupByDate } = useTransactionApi()

const handleDepositClick = () => {
  router.push({ path: '/deposit/chain', query: { token: token.value?.symbol || '' } })
}
const handleWithdrawClick = () => {
  router.push({ path: '/withdraw/chain', query: { token: token.value?.symbol || '' } })
}

async function fetchTokenTransactions(tokenId: number) {
  try {
    const [deposits, withdrawals, invoices, checks] = await Promise.all([
      getUserDeposits(),
      getUserWithdrawals(),
      getUserInvoices(),
      getUserChecks(),
    ])

    const tokenData = await getTokenById(tokenId)
    if (!tokenData) return []

    const mapTx = (tx: any, type: string): TransactionUI => ({
      id: tx.id,
      amount: tx.amount || 0,
      token: tx.token || tx.tokenSymbol,
      tokenId: tx.tokenId,
      date: tx.createdAt,
      status: (tx.status || 'unknown').toLowerCase(),
      address: tx.depositAddress || tx.destinationAddress || tx.activatedByUsername || '',
      type,
      creatorTelegramId: tx.creatorTelegramId,
      activatedByTelegramId: tx.activatedByTelegramId,
    })

    return [
      ...deposits.map(tx => mapTx(tx, 'deposit')),
      ...withdrawals.map(tx => mapTx(tx, 'withdrawal')),
      ...invoices.map(tx => mapTx(tx, 'invoice')),
      ...checks.map(tx => mapTx(tx, 'check')),
    ].filter(tx => tx.token === tokenData.symbol)
     .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  } catch (err) {
    console.error(err)
    return []
  }
}

onMounted(async () => {
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => router.push('/'))
  }

  const tokenId = Number(route.params.id)
  if (!tokenId || isNaN(tokenId)) {
    router.push('/')
    return
  }

  try {
    loading.value = true
    const [tokenData, balanceData] = await Promise.all([getTokenById(tokenId), getBalances()])
    if (!tokenData) throw new Error('Token not found')

    token.value = tokenData
    balance.value = balanceData.data?.available[tokenData.symbol] || 0

    transactions.value = await fetchTokenTransactions(tokenId)
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
})

function formatAmount(value: number) {
  return Number(value.toFixed(2)).toString()
}

function formatBalance(value: number, maxDecimals = 8) {
  const [intPart, decPart] = value.toString().split('.')
  const formattedInt = Number(intPart).toLocaleString('en-US')
  if (!decPart || Number(decPart) === 0) return formattedInt
  return formattedInt + '.' + decPart.slice(0, maxDecimals)
}
</script>
