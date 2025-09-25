<template>
  <div class="flex flex-col w-full mt-4">
    <BackButton />

    <!-- Loading -->
    <div v-if="loading" class="flex flex-col items-center justify-center">
      <Spinner />
      <span class="text-gray-400">Loading transaction...</span>
    </div>
    <!-- Error -->
    <div v-else-if="error" class="text-center text-red-500">{{ error }}</div>

    <!-- Transaction Details -->
    <div v-else-if="transaction" class="flex flex-col w-full">
      <!-- Icon / Type -->
      <section class="flex flex-col mb-4 justify-center items-center w-full">
        <span
          class="text-base font-bold w-20 h-20 flex items-center justify-center text-white rounded-full bg-blue-600"
        >
          {{ 
            {
              'deposit': 'Deposit',
              'withdrawal': 'Withdrwal',
              'invoice': 'Invoice',
              'check': 'Check'
            }[transaction?.type || ''] || '?' 
          }}
        </span>
      </section>

      <!-- Summary -->
      <section class="flex flex-col space-y-2 justify-center items-center w-full">
        <h1 class="text-base font-semibold">
          {{ getTransactionTypeText }}
        </h1>
        <i class="text-2xl text-white">
          {{ transaction.amount }} {{ transaction.token }}
        </i>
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
          <span class="h-12 w-12 flex items-center justify-center rounded-full bg-blue-600">
            <UIcon name="bitcoin-icons:send-filled" class="text-white text-[1.5rem]" />
          </span>
          <div class="flex w-full items-center pl-1 justify-between">
            <div class="flex flex-col items-start justify-center space-y-0.5">
              <h1 class="text-[0.8rem] font-bold text-gray-400">
                {{ 
                  {
                    'deposit': 'From',
                    'withdrawal': 'To',
                    'invoice': isCreator ? 'Paid by' : 'Created by',
                    'check': isCreator ? 'Claimed by' : 'Created by'
                  }[transaction?.type || ''] || 'Address' 
                }}
              </h1>
              <h1 class="text-sm text-white">
                {{ 
                  ['invoice', 'check'].includes(transaction?.type || '') 
                    ? (isCreator ? transaction.activatedByUsername : transaction.activatedByUsername) || 'Unknown'
                    : truncateAddress(transaction.address) 
                }}
              </h1>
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
  creatorTelegramId?: number
  activatedByTelegramId?: number
  activatedByUsername?: string
}

  declare global {
  interface Window {
    Telegram: any
  }
}

const route = useRoute()
const router = useRouter()
const transaction = ref<TransactionUI | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const telegramUser = ref<any>(JSON.parse(localStorage.getItem('telegramUser') || 'null')) // Replace 'any' with your Telegram user type

const { getDepositById, getWithdrawalById } = useDepositHistoryApi()
const { getInvoiceById } = useInvoiceApi()
const { getCheckById } = useCheckApi()

onMounted(async () =>{
    if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp

    WebApp.ready()           // mark WebApp as ready
    WebApp.expand()          // optional: expand to full height

    // Show the back button in the Telegram header
    WebApp.BackButton.show()

    // Handle the back button click
    WebApp.BackButton.onClick(() => { // or whatever token you want to use
      router.push("/history")
    })
  }
})

const isDeposit = computed(() => transaction.value?.type === 'deposit')

const truncateAddress = (address: string) => {
  if (!address) return ''
  return address.length <= 16 ? address : `${address.slice(0, 6)}...${address.slice(-6)}`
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

const isCreator = computed(() => {
  console.log('Transaction:', transaction.value)
  console.log('Telegram User:', telegramUser.value)
  console.log('Creator ID:', transaction.value?.creatorTelegramId)
  console.log('Activator ID:', transaction.value?.activatedByTelegramId)
  console.log('Activator Username:', transaction.value?.activatedByUsername)
  
  if (!transaction.value || !telegramUser.value) return false
  
  return ['invoice', 'check'].includes(transaction.value.type) && 
    transaction.value.creatorTelegramId === telegramUser.value.id
})

const isActivator = computed(() => {
  if (!transaction.value || !telegramUser.value) return false
  
  return ['invoice', 'check'].includes(transaction.value.type) && 
    transaction.value.activatedByTelegramId === telegramUser.value.id
})

const getTransactionTypeText = computed(() => {
  if (!transaction.value) return ''
  
  const typeMap = {
    'deposit': 'Received',
    'withdrawal': 'Sent',
    'invoice': isCreator.value ? 'Requested' : 'Paid',
    'check': isCreator.value ? 'Created' : 'Claimed'
  }
  
  return typeMap[transaction.value.type] || 'Unknown'
})

async function fetchTransaction() {
  loading.value = true
  error.value = null

  try {
    const idParam = route.params.id
    const type = route.query.type as string

    if (!idParam || !type) {
      throw new Error('Transaction ID or type not found')
    }

    console.log('Fetching transaction:', { idParam, type })

    switch (type) {
      case 'deposit': {
        const res = await getDepositById(Number(idParam))
        if (res.status === 'success' && res.data) {
          transaction.value = {
            id: res.data.id,
            amount: res.data.amount || 0,
            token: res.data.token || '',
            usdAmount: res.data.usdValue ?? 0,
            date: res.data.createdAt || new Date().toISOString(),
            status: (res.data.status || 'unknown').toLowerCase(),
            address: res.data.depositAddress || '',
            type: 'deposit'
          }
        }
        break
      }
      case 'withdrawal': {
        const res = await getWithdrawalById(Number(idParam))
        if (res.status === 'success' && res.data) {
          transaction.value = {
            id: res.data.id,
            amount: res.data.amount || 0,
            token: res.data.token || '',
            usdAmount: res.data.usdValue ?? 0,
            date: res.data.createdAt || new Date().toISOString(),
            status: (res.data.status || 'unknown').toLowerCase(),
            address: res.data.destinationAddress || '',
            type: 'withdrawal'
          }
        }
        break
      }
      case 'invoice': {
        const res = await getInvoiceById(idParam.toString())
        if (res.status === 'success' && res.data) {
          transaction.value = {
            id: res.data.publicId,
            amount: res.data.amount || 0,
            token: res.data.token || '',
            usdAmount: res.data.usdAmount ?? 0,
            date: res.data.createdAt || new Date().toISOString(),
            status: (res.data.status || 'unknown').toLowerCase(),
            address: res.data.publicId || '',
            creatorTelegramId: res.data.creatorTelegramId,
            activatedByTelegramId: res.data.activatedByTelegramId,
            activatedByUsername: res.data.activatedByUsername,
            type: 'invoice'
          }
        }
        break
      }
      case 'check': {
        const res = await getCheckById(idParam.toString())
        if (res.status === 'success' && res.data) {
          transaction.value = {
            id: res.data.publicId,
            amount: res.data.amount || 0,
            token: res.data.token || '',
            usdAmount: res.data.usdAmount ?? 0,
            date: res.data.createdAt || new Date().toISOString(),
            status: (res.data.status || 'unknown').toLowerCase(),
            address: res.data.publicId || '',
            creatorTelegramId: res.data.creatorTelegramId,
            activatedByTelegramId: res.data.activatedByTelegramId,
            activatedByUsername: res.data.activatedByUsername,
            type: 'check'
          }
        }
        break
      }
      default:
        throw new Error('Invalid transaction type')
    }

    if (!transaction.value) {
      throw new Error('Transaction not found')
    }

  } catch (err: any) {
    console.error('Error fetching transaction:', err)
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
