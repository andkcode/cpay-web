<template>
  <div class="flex flex-col w-full mt-4">
    <BackButton />

    <!-- Loading -->
    <div v-if="loading" class="text-center text-gray-400">Loading transaction...</div>

    <!-- Error -->
    <div v-else-if="error" class="text-center text-red-500">{{ error }}</div>

    <!-- Transaction Details -->
    <div v-else-if="transaction" class="flex flex-col w-full">
      <!-- Icon / Type -->
      <section class="flex flex-col mb-4 justify-center items-center w-full">
        <span
          class="text-base font-bold w-20 h-20 flex items-center justify-center bg-blue-600 text-white rounded-full"
        >
          {{ isDeposit ? 'D' : 'W' }}
        </span>
      </section>

      <!-- Summary -->
      <section class="flex flex-col space-y-2 justify-center items-center w-full">
        <h1 class="text-base font-semibold">
          {{ isDeposit ? 'Received' : 'Sent' }}
        </h1>
        <h1 class="text-2xl font-bold text-white">
          {{ transaction.amount }} {{ transaction.token }}
        </h1>
        <h2 v-if="transaction.usdAmount" class="text-sm text-gray-400">
          ~${{ transaction.usdAmount.toFixed(2) }} USD
        </h2>
      </section>

      <!-- Details Buttons -->
      <section class="flex flex-col space-y-2 mt-2 w-full">
        <!-- ID -->
        <UButton
          class="flex bg-transparent w-full hover:bg-blue-600/20 active:bg-blue-800/20 items-center justify-center px-0 rounded-lg cursor-pointer transition-colors"
        >
          <span class="w-11 h-11 flex items-center justify-center rounded-full bg-blue-600">
            <UIcon name="gravity-ui:hashtag" class="text-white text-[1.5rem]" />
          </span>
          <div class="flex w-full items-center pl-1 justify-between">
            <div class="flex flex-col items-start justify-center space-y-0.5">
              <h1 class="text-[0.8rem] font-bold text-gray-400">ID</h1>
              <h1 class="text-sm text-white">{{ transaction.id }}</h1>
            </div>
          </div>
        </UButton>

        <!-- Date -->
        <UButton
          class="flex bg-transparent w-full hover:bg-blue-600/20 active:bg-blue-800/20 items-center justify-center px-0 rounded-lg cursor-pointer transition-colors"
        >
          <span class="w-11 h-11 flex items-center justify-center rounded-full bg-blue-600">
            <UIcon name="lets-icons:date-today" class="text-white text-[1.5rem]" />
          </span>
          <div class="flex w-full items-center pl-1 justify-between">
            <div class="flex flex-col items-start justify-center space-y-0.5">
              <h1 class="text-[0.8rem] font-bold text-gray-400">Date</h1>
              <h1 class="text-sm text-white">{{ formatDate(transaction.date) }}</h1>
            </div>
          </div>
        </UButton>

        <!-- Address / To -->
        <UButton
          class="flex bg-transparent w-full hover:bg-blue-600/20 active:bg-blue-800/20 items-center justify-center px-0 rounded-lg cursor-pointer transition-colors"
        >
          <span class="w-11 h-11 flex items-center justify-center rounded-full bg-blue-600">
            <UIcon name="bitcoin-icons:send-filled" class="text-white text-[1.5rem]" />
          </span>
          <div class="flex w-full items-center pl-1 justify-between">
            <div class="flex flex-col items-start justify-center space-y-0.5">
              <h1 class="text-[0.8rem] font-bold text-gray-400">
                {{ isDeposit ? 'From' : 'To' }}
              </h1>
              <h1 class="text-sm text-white">{{ truncateAddress(transaction.address) }}</h1>
            </div>
            <button 
              @click.stop="copyToClipboard(transaction.address)"
              class="p-2 text-gray-400 hover:text-white transition-colors"
            >
              <UIcon name="ph:copy" class="text-[1.2rem]" />
            </button>
          </div>
        </UButton>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useDepositHistoryApi } from '~/composables/useDepositHistoryApi'

interface TransactionUI {
  id: number
  amount: number
  token: string
  usdAmount?: number
  date: string
  status: string
  address: string
  type: 'deposit' | 'withdrawal'
}

const route = useRoute()
const transaction = ref<TransactionUI | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)

const { getDepositById, getWithdrawalById } = useDepositHistoryApi()

const isDeposit = computed(() => transaction.value?.type === 'deposit')

const truncateAddress = (address: string) => {
  if (!address) return ''
  return address.length <= 12 ? address : `${address.slice(0, 6)}...${address.slice(-6)}`
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  const day = d.getDate()
  const month = d.toLocaleString('en-US', { month: 'long' })
  const hours = String(d.getHours()).padStart(2, '0')
  const minutes = String(d.getMinutes()).padStart(2, '0')
  return `${day} ${month} at ${hours}:${minutes}`
}

const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    alert('Address copied to clipboard!')
  } catch (err) {
    console.error('Failed to copy:', err)
    alert('Failed to copy address')
  }
}

async function fetchTransaction() {
  loading.value = true
  error.value = null

  try {
    const idParam = route.params.id
    if (!idParam) throw new Error('Transaction ID not found')
    const id = Number(idParam)
    if (isNaN(id)) throw new Error('Invalid transaction ID')

    const depositRes = await getDepositById(id)
    if (depositRes.status === 'success' && depositRes.data) {
      transaction.value = {
        id: depositRes.data.id,
        amount: depositRes.data.amount,
        token: depositRes.data.token,
        usdAmount: depositRes.data.usdValue ?? 0,
        date: depositRes.data.createdAt,
        status: depositRes.data.status.toLowerCase(),
        address: depositRes.data.depositAddress,
        type: 'deposit',
      }
      return
    }

    const withdrawalRes = await getWithdrawalById(id)
    if (withdrawalRes.status === 'success' && withdrawalRes.data) {
      transaction.value = {
        id: withdrawalRes.data.id,
        amount: withdrawalRes.data.amount,
        token: withdrawalRes.data.token,
        usdAmount: withdrawalRes.data.usdValue ?? 0,
        date: withdrawalRes.data.createdAt,
        status: withdrawalRes.data.status.toLowerCase(),
        address: withdrawalRes.data.destinationAddress,
        type: 'withdrawal',
      }
      return
    }

    throw new Error('Transaction not found')
  } catch (err: any) {
    error.value = err.message || 'Failed to fetch transaction'
  } finally {
    loading.value = false
  }
}

onMounted(fetchTransaction)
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
