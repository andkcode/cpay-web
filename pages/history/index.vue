<template>
  <div class="flex flex-col items-center justify-center w-full mt-4">
    <section class="flex flex-col items-center justify-center text-center w-full">
      <h2 class="text-base font-bold self-start text-[#8b8b8b] pb-4">TRANSACTION HISTORY</h2>
    </section>

    <section class="flex flex-col w-full">
      <div v-if="loading" class="flex flex-col items-center justify-center">
      <Spinner />
      <span class="text-gray-400">Loading transaction...</span>
    </div>      <div v-else-if="error" class="text-red-500 text-center py-4">{{ error }}</div>
      <div v-else>
        <div v-if="transactionGroups.length === 0" class="text-gray-400 text-center py-4">
          No transactions found.
        </div>

        <div v-for="group in transactionGroups" :key="group.date" class="mb-6">
          <h3 class="text-[0.8rem] font-semibold text-[#8b8b8b] mb-2">{{ group.displayDate }}</h3>

          <UButton
            v-for="tx in group.transactions"
            :key="tx.id + tx.type"
            :to="`/history/${tx.id}`"
            class="flex bg-transparent w-full px-3 hover:bg-blue-600/20 active:bg-blue-800/20 items-center justify-center rounded-lg cursor-pointer transition-colors mb-2"
          >
            <span
              class="w-11 h-11 flex items-center justify-center rounded-full"
              :class="tx.status === 'pending' ? 'bg-yellow-600' : 'bg-blue-600'"
            >
              {{ 
                {
                  'deposit': 'D',
                  'withdrawal': 'W',
                  'invoice': 'I',
                  'check': 'C'
                }[tx?.type || ''] || '?' 
              }}
         </span>

            <div class="flex w-full items-center pl-1 justify-between">
              <div class="flex flex-col items-start justify-center space-y-0.5">
                <h1 class="text-sm font-bold text-white">{{ truncateAddress(tx.address) }}</h1>
                <h1 class="text-[0.8rem] text-gray-400">{{ formatDate(tx.date) }}</h1>
              </div>
              <div class="flex flex-col items-center justify-center">
                <i
                  class="text-sm"
                  :class="{
                    'text-green-500': ['deposit'].includes(tx.type) || 
                      (tx.type === 'check' && tx.activatedByTelegramId === telegramUser?.id) ||
                      (tx.type === 'invoice' && tx.creatorTelegramId === telegramUser?.id),
                    'text-red-500': ['withdrawal'].includes(tx.type) || 
                      (tx.type === 'check' && tx.creatorTelegramId === telegramUser?.id) ||
                      (tx.type === 'invoice' && tx.activatedByTelegramId === telegramUser?.id),
                  }"
                >
                  {{ 
                    {
                      'deposit': '+ ',
                      'withdrawal': '- ',
                      'check': tx.activatedByTelegramId === telegramUser?.id ? '+ ' : '- ',
                      'invoice': tx.creatorTelegramId === telegramUser?.id ? '+ ' : '- '
                    }[tx.type] + tx.amount + ' ' + tx.token 
                  }}
                </i>
              </div>
            </div>
          </UButton>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useDepositHistoryApi } from '~/composables/useDepositHistoryApi'
import { useTransactionGroups } from '~/composables/useTransactionGroups'
import { useInvoiceApi } from '~/composables/useInvoiceApi'
import { useCheckApi } from '~/composables/useCheckApi'

  declare global {
  interface Window {
    Telegram: any
  }
}

interface TransactionUI {
  id: number | string
  amount: number
  token: string
  usdAmount?: number
  date: string
  status: string
  address: string
  type: 'deposit' | 'withdrawal' | 'invoice' | 'check'
  typeIcon: string
  creatorTelegramId?: number
  activatedByTelegramId?: number
}

const history = ref<TransactionUI[]>([])
const route = useRoute()
const router = useRouter()
const loading = ref(true)
const error = ref<string | null>(null)
const telegramUser = ref<any>(JSON.parse(localStorage.getItem('telegramUser') || 'null'))

const { getUserDeposits, getUserWithdrawals } = useDepositHistoryApi()
const { getUserInvoices } = useInvoiceApi()
const { getUserChecks } = useCheckApi()
const { groupByDate } = useTransactionGroups()

const transactionGroups = computed(() => groupByDate(history.value))

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  const day = d.getDate()
  const month = d.toLocaleString('en-US', { month: 'short' })
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  return `${day} ${month} ${hours}:${minutes}`
}

const truncateAddress = (address: string) => {
  if (!address) return ''
  return address.length <= 16 ? address : `${address.slice(0, 6)}...${address.slice(-6)}`
}

onMounted(async () =>{
    if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp

    WebApp.ready()           // mark WebApp as ready
    WebApp.expand()          // optional: expand to full height

    // Show the back button in the Telegram header
    WebApp.BackButton.show()

    // Handle the back button click
    WebApp.BackButton.onClick(() => { // or whatever token you want to use
      router.push("/")
    })
  }
})

async function fetchHistory() {
  loading.value = true
  error.value = null

  try {
    // Fetch all in parallel
    const [depositsResp, withdrawalsResp, invoicesResp, checksResp] = await Promise.all([
      getUserDeposits(),
      getUserWithdrawals(),
      getUserInvoices(),
      getUserChecks(),
    ])

    if (depositsResp.status !== 'success') throw new Error(depositsResp.message || 'Failed to fetch deposits')
    if (withdrawalsResp.status !== 'success') throw new Error(withdrawalsResp.message || 'Failed to fetch withdrawals')
    if (invoicesResp.status !== 'success') throw new Error(invoicesResp.message || 'Failed to fetch invoices')
    if (checksResp.status !== 'success') throw new Error(checksResp.message || 'Failed to fetch checks')

    const mapDeposits = (d: any): TransactionUI => ({
      id: d.id || 0,
      amount: d.amount || 0,
      token: d.token || '',
      usdAmount: d.usdAmount ?? 0,
      date: d.createdAt || new Date().toISOString(),
      status: (d.status || 'unknown').toLowerCase(),
      address: d.depositAddress || '',
      type: 'deposit',
      typeIcon: 'bitcoin-icons:receive-filled',
    })

    const mapWithdrawals = (w: any): TransactionUI => ({
      id: w.id || 0,
      amount: w.amount || 0,
      token: w.token || '',
      usdAmount: w.usdAmount ?? 0,
      date: w.createdAt || new Date().toISOString(),
      status: (w.status || 'unknown').toLowerCase(),
      address: w.destinationAddress || '',
      type: 'withdrawal',
      typeIcon: 'bitcoin-icons:send-filled',
    })

    const mapInvoices = (inv: any): TransactionUI => ({
      id: inv.publicId || 0,
      amount: inv.amount || 0,
      token: inv.tokenSymbol || '',
      usdAmount: inv.usdAmount ?? 0,
      date: inv.createdAt || new Date().toISOString(),
      status: (inv.status || 'unknown').toLowerCase(),
      address: inv.activatedByUsername || '',
      type: 'invoice',
      typeIcon: 'material-symbols:invoice-outline',
      creatorTelegramId: inv.creatorTelegramId,
      activatedByTelegramId: inv.activatedByTelegramId,
    })

    const mapChecks = (ch: any): TransactionUI => ({
      id: ch.publicId || 0,
      amount: ch.amount || 0,
      token: ch.tokenSymbol || '',
      usdAmount: ch.usdAmount ?? 0,
      date: ch.createdAt || new Date().toISOString(),
      status: (ch.status || 'unknown').toLowerCase(),
      address: ch.activatedByUsername || '',
      type: 'check',
      typeIcon: 'material-symbols:receipt-long-outline',
      creatorTelegramId: ch.creatorTelegramId,
      activatedByTelegramId: ch.activatedByTelegramId,
    })

    history.value = [
      ...depositsResp.data.map(mapDeposits),
      ...withdrawalsResp.data.map(mapWithdrawals),
      ...invoicesResp.data.map(mapInvoices),
      ...checksResp.data.map(mapChecks),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  } catch (err: any) {
    console.error('Transaction fetch error:', err)
    error.value = err.message || 'Error fetching transaction history'
  } finally {
    loading.value = false
  }
}

onMounted(fetchHistory)
</script>

<style scoped>
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-thumb {
  background: #444;
  border-radius: 4px;
}
</style>
