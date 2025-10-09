<template>
  <div class="flex flex-col items-center justify-center w-full mt-4">
    <!-- Loading State -->
    <div
      v-if="loading"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <template v-else-if="token">
      <!-- Token Icon & Balance -->
      <section
        class="flex flex-col items-center space-y-3 justify-center w-full"
      >
        <!-- Token Icon -->
        <div
          class="w-20 h-20 rounded-full bg-white flex self-center justify-self-center overflow-hidden"
        >
          <img
            :src="token.imageDataUrl"
            :alt="token.symbol"
            class="w-20 h-20"
          />
        </div>

        <!-- Balance -->
        <div
          class="relative flex flex-col items-center justify-center text-center space-y-1.5 w-full"
        >
          <h1>{{ $t('your') }} {{ token.name }} {{ $t('balance') }}</h1>
          <!-- USD Balance -->
          <div
            class="relative flex-col space-y-1 flex items-center justify-center"
          >
            <h1 class="text-3xl font-bold text-white relative">
              {{
                showBalance
                  ? '$' + formatAmount(balance * (token.price || 0))
                  : hidedBalance
              }}
            </h1>

            <!-- Eye Button absolute, centered vertically & horizontally relative to h1 -->
            <UButton
              size="xl"
              :icon="showBalance ? 'famicons:eye' : 'famicons:eye-off'"
              @click="toggleShowBalance"
              class="absolute cursor-pointer right-[-2.5rem] top-[-0.1rem] text-[#9b9b9b] bg-transparent hover:bg-transparent active:bg-transparent"
            />
            <!-- Token Balance -->
            <h2 class="text-[#9b9b9b] relative z-10">
              {{
                showBalance
                  ? '$' + formatBalance(balance) + ' ' + token.symbol
                  : hidedBalance
              }}
            </h2>
          </div>
        </div>
      </section>

      <!-- Action Buttons -->
      <section
        class="flex justify-center items-center w-full mt-4 mb-4 space-x-8"
      >
        <button
          class="cursor-pointer flex flex-col items-center justify-center"
        >
          <UButton
            @click="handleDepositClick"
            icon="ic:round-call-received"
            class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 p-2 cursor-pointer text-white rounded-full transition-colors duration-200"
          />
          <p class="mt-1 text-white font-semibold text-sm">
            {{ $t('deposit') }}
          </p>
        </button>

        <!-- Withdraw -->
        <button
          class="cursor-pointer flex flex-col items-center justify-center"
        >
          <UButton
            icon="ic:round-call-made"
            @click="handleDepositWIthdraw"
            class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 p-2 cursor-pointer text-white rounded-full transition-colors duration-200"
          />
          <p class="mt-1 text-white font-semibold text-sm">
            {{ $t('withdraw') }}
          </p>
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
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceApi } from '@/composables/useBalanceApi'
import { useDepositHistoryApi } from '@/composables/useDepositHistoryApi'
import { useInvoiceApi } from '@/composables/useInvoiceApi'
import { useCheckApi } from '@/composables/useCheckApi'
import { useTransactionGroups } from '@/composables/useTransactionGroupsApi'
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
const token = ref<Token | null>(null)
const balance = ref(0)
const transactions = ref([])
const telegramUser = ref<any>(
  JSON.parse(localStorage.getItem('telegramUser') || 'null')
) // Replace 'any' with your Telegram user type

const userId = telegramUser.value?.id || 0

function toggleShowBalance() {
  showBalance.value = !showBalance.value
}

// Get APIs
const { getTokenById } = useTokenApi()
const { getBalances } = useBalanceApi()
const { getUserDeposits, getUserWithdrawals } = useDepositHistoryApi()
const { getUserInvoices } = useInvoiceApi()
const { getUserChecks } = useCheckApi()

const { groupByDate } = useTransactionGroups()
const transactionGroups = computed(() => groupByDate(transactions.value))

const handleDepositClick = () => {
  router.push({
    path: '/deposit/chain',
    query: { token: token.value?.symbol || '' },
  })
}

const handleDepositWIthdraw = () => {
  router.push({
    path: '/withdraw/chain',
    query: { token: token.value?.symbol || '' },
  })
}

async function fetchTokenTransactions(tokenId: number) {
  try {
    const [deposits, withdrawals, invoices, checks] = await Promise.all([
      getUserDeposits(),
      getUserWithdrawals(),
      getUserInvoices(),
      getUserChecks(),
    ])

    const token = await getTokenById(tokenId)

    const mapTransaction = (tx: any, type: string): TransactionUI => ({
      id: tx.id,
      publicId: tx.publicId,
      amount: tx.amount || 0,
      token: tx.token || tx.tokenSymbol,
      tokenPrice: token?.price || 0,
      tokenId: tx.tokenId,
      date: tx.createdAt,
      status: (tx.status || 'unknown').toLowerCase(),
      address:
        tx.depositAddress ||
        tx.destinationAddress ||
        tx.activatedByUsername ||
        '',
      type,
      creatorTelegramId: tx.creatorTelegramId,
      activatedByTelegramId: tx.activatedByTelegramId,
    })

    // Combine and filter transactions for this token
    const allTransactions = [
      ...deposits.data.map((tx) => mapTransaction(tx, 'deposit')),
      ...withdrawals.data.map((tx) => mapTransaction(tx, 'withdrawal')),
      ...invoices.data.map((tx) => mapTransaction(tx, 'invoice')),
      ...checks.data.map((tx) => mapTransaction(tx, 'check')),
    ]
      .filter((tx) => tx.token === token?.symbol)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    return allTransactions
  } catch (error) {
    console.error('Failed to fetch transactions:', error)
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

  const tokenId = Number(route.params.id) // Change from symbol to id
  if (!tokenId || isNaN(tokenId)) {
    router.push('/')
    return
  }

  try {
    loading.value = true
    const [tokenData, balanceData] = await Promise.all([
      getTokenById(tokenId),
      getBalances(),
    ])

    if (!tokenData) {
      throw new Error('Token not found')
    }

    token.value = tokenData
    balance.value = balanceData.data?.available[tokenData.symbol] || 0

    transactions.value = await fetchTokenTransactions(tokenId)
    console.log('Fetched transactions:', transactions.value)
  } catch (error) {
    console.error('Failed to load asset details:', error)
  } finally {
    loading.value = false
  }
})

function formatAmount(value: number) {
  return Number(value.toFixed(2)).toString()
}

function formatBalance(value: number, maxDecimals = 8): string {
  const [integer, decimal] = value.toString().split('.')
  const formattedInteger = Number(integer).toLocaleString('en-US')

  if (!decimal || Number(decimal) === 0) return formattedInteger
  return formattedInteger + '.' + decimal.slice(0, maxDecimals)
}
</script>
