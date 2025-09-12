<template>
  <div class="flex flex-col items-center justify-center w-full mt-4">
    <back-button/>
    <section class="flex flex-col items-center justify-center text-center w-full">
      <h2 class="text-base font-bold self-start text-[#8b8b8b] pb-4">TRANSACTION HISTORY</h2>
    </section>

    <section class="flex flex-col w-full">
      <div v-if="loading" class="text-gray-400 text-center py-4">Loading history...</div>
      <div v-else-if="error" class="text-red-500 text-center py-4">{{ error }}</div>
      <div v-else>
        <div v-for="group in transactionGroups" :key="group.date" class="mb-6">
          <h3 class="text-[0.8rem] font-semibold text-[#8b8b8b] mb-2">
            {{ group.displayDate }}
          </h3>

          <UButton
            v-for="tx in group.transactions"
            :key="tx.id + tx.type"
            :to="`/history/${tx.id}`"
            class="flex bg-transparent w-full hover:bg-blue-600/20 active:bg-blue-800/20 items-center justify-center px-0 rounded-lg cursor-pointer transition-colors mb-2"
          >
            <span
              class="w-11 h-11 flex items-center justify-center rounded-full"
              :class="tx.status === 'pending' ? 'bg-yellow-600' : 'bg-blue-600'"
            >
              <UIcon
                :name="tx.typeIcon"
                class="text-white text-[1.8rem]"
              />
            </span>

            <div class="flex w-full items-center pl-1 justify-between">
              <div class="flex flex-col items-start justify-center space-y-0.5">
                <h1 class="text-sm font-bold text-white">{{ truncateAddress(tx.address) }}</h1>
                <h1 class="text-[0.8rem] text-gray-400">{{ formatDate(tx.date) }}</h1>
              </div>
              <div class="flex flex-col items-center justify-center">
                <h1
                  class="font-bold text-sm"
                  :class="[
                    (tx.type === 'deposit' || tx.type === 'invoice' || tx.type === 'check') ? 'text-green-500' : 'text-white'
                  ]"
                >
                  {{ (tx.type === 'withdrawal' ? '-' : '+') + tx.amount + ' ' + tx.token }}
                </h1>
              </div>
            </div>
          </UButton>
        </div>

        <div v-if="history.length === 0" class="text-gray-400 text-center py-4">
          No transactions found.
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
}

const history = ref<TransactionUI[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

const { getUserDeposits, getUserWithdrawals } = useDepositHistoryApi()
const { getUserInvoices } = useInvoiceApi()
const { getUserChecks } = useCheckApi()
const { groupByDate } = useTransactionGroups()

const transactionGroups = computed(() => groupByDate(history.value))

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  const day = d.getDate()
  const month = d.toLocaleString('en-US', { month: 'short' })
  const hours = d.getHours().toString().padStart(2, '0')
  const minutes = d.getMinutes().toString().padStart(2, '0')
  return `${day} ${month} ${hours}:${minutes}`
}

const truncateAddress = (address: string) => {
  if (!address) return ''
  if (address.length <= 12) return address
  return `${address.slice(0, 6)}...${address.slice(-6)}`
}

async function fetchHistory() {
  loading.value = true
  error.value = null

  try {
    const depositsResp = await getUserDeposits()
    if (depositsResp.status !== 'success') throw new Error(depositsResp.message || 'Failed to fetch deposits')
    const deposits: TransactionUI[] = depositsResp.data.map(d => ({
      id: d.id,
      amount: d.amount,
      token: d.token,
      usdAmount: d.usdAmount ?? 0,
      date: d.createdAt,
      status: d.status.toLowerCase(),
      address: d.depositAddress,
      type: 'deposit',
      typeIcon: 'bitcoin-icons:receive-filled'
    }))

    const withdrawalsResp = await getUserWithdrawals()
    if (withdrawalsResp.status !== 'success') throw new Error(withdrawalsResp.message || 'Failed to fetch withdrawals')
    const withdrawals: TransactionUI[] = withdrawalsResp.data.map(w => ({
      id: w.id,
      amount: w.amount,
      token: w.token,
      usdAmount: w.usdAmount ?? 0,
      date: w.createdAt,
      status: w.status.toLowerCase(),
      address: w.destinationAddress,
      type: 'withdrawal',
      typeIcon: 'bitcoin-icons:send-filled'
    }))

    const invoicesResp = await getUserInvoices()
    if (invoicesResp.status !== 'success') throw new Error(invoicesResp.message || 'Failed to fetch invoices')
    const invoices: TransactionUI[] = invoicesResp.data.map(inv => ({
      id: inv.publicId,
      amount: inv.amount,
      token: inv.tokenSymbol,
      usdAmount: inv.usdAmount ?? 0,
      date: inv.createdAt,
      status: inv.status.toLowerCase(),
      address: inv.publicId,
      type: 'invoice',
      typeIcon: 'material-symbols:invoice-outline'
    }))

    const checksResp = await getUserChecks()
    if (checksResp.status !== 'success') throw new Error(checksResp.message || 'Failed to fetch checks')
    const checks: TransactionUI[] = checksResp.data.map(ch => ({
      id: ch.publicId,
      amount: ch.amount,
      token: ch.tokenSymbol,
      usdAmount: ch.usdAmount ?? 0,
      date: ch.createdAt,
      status: ch.status.toLowerCase(),
      address: ch.publicId,
      type: 'check',
      typeIcon: 'material-symbols:receipt-long-outline'
    }))

    history.value = [...deposits, ...withdrawals, ...invoices, ...checks]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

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
