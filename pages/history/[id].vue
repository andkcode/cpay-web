<template>
  <div class="flex flex-col w-full mt-4">
    <!-- Loading -->
    <div v-if="loading" class="flex flex-col items-center justify-center">
      <Spinner />
      <span class="text-gray-400">Loading transaction...</span>
    </div>
    <!-- Error -->
    <div v-else-if="error" class="text-center text-red-500">{{ error }}</div>

    <!-- Transaction Details -->
    <div v-else-if="transaction" class="flex flex-col w-full">
      <!-- Icon / Type / Summary -->
      <section class="flex flex-col space-y-4 items-center justify-center w-full">
        <!-- Icon -->
        <div 
          v-if="tokenData?.imageBase64 && tokenData?.imageType" 
          class="w-22 h-22 flex items-center justify-center rounded-full overflow-hidden shadow-lg"
        >
          <img 
            :src="`data:${tokenData.imageType};base64,${tokenData.imageBase64}`"
            :alt="transaction?.token"
            class="w-22 object-cover rounded-full"
          />
        </div>
        <span 
          v-else
          class="text-xl font-bold w-22 h-22 flex items-center justify-center text-white rounded-full bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg"
        >
          {{ transaction?.token || '?' }}
        </span>

        <!-- Transaction Info -->
        <div class="flex flex-col items-center space-y-1">
          <!-- Type -->
          <h1 class="text-base font-normal text-white">
            {{ getTransactionTypeText }}
          </h1>
          
          <!-- Amount -->
          <div :class="getTransactionSign(transaction) === '-' ? 'text-white' : 'text-green-500'" class="flex flex-col items-center space-y-1">
            <h2 class="text-2xl font-semibold tracking-wide">
              <span class="font-semibold">{{ getTransactionSign(transaction) }}</span>{{ transaction.amount }} 
              <span class="">{{ transaction.token }}</span>
            </h2>
            <h3 class="text-sm text-[#9b9b9b]">
               ${{ formatBalance(transaction.amount * tokenPrice) }}
            </h3>
          </div>
        </div>

        <section class="flex flex-col items-center justify-center w-full">
          <!-- Whole row is clickable -->
          <div 
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden 
                  cursor-pointer group rounded-xl transition-colors duration-200"
            @click="copyToClipboard"
          >
            <div class="flex flex-row space-x-2 items-center justify-center">
              <UButton
                class="flex-row flex items-center rounded-full justify-center 
                      bg-blue-800 hover:bg-blue-700 active:bg-blue-600 cursor-pointer transition-colors duration-200 text-white w-10 h-10"
              >
                <UIcon name="heroicons:hashtag-16-solid" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col space-y-0.5 items-start justify-center">
                <span class="text-sm text-[#9b9b9b]">Status and ID</span>
                <h3 class="text-sm text-white">
                  {{ transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1) }}
                  ⚬ <span class="text-blue-600">#{{ transaction.id }}</span>
                </h3>
              </div>
            </div>

            <!-- Copy icon changes when clicked -->
            <Transition name="fade-scale" mode="out-in">
              <UIcon 
                :key="copy"
                :name="copy ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
                class="w-5 h-5 duration-200 text-blue-600 transition-transform"
              />
            </Transition>
          </div>
        </section>


        <!-- Date -->
        <div class="flex items-center justify-center space-x-2 mt-2">
          <UIcon name="heroicons:clock" class="text-gray-500 w-4 h-4" />
          <span class="text-sm text-gray-500 font-medium">{{ formatDate(transaction.date) }}</span>
        </div>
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
import { useTokenApi } from '~/composables/useTokenApi'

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
const tokenPrice = ref(0)
const copy = ref(false)
const error = ref<string | null>(null)
const telegramUser = ref<any>(JSON.parse(localStorage.getItem('telegramUser') || 'null')) // Replace 'any' with your Telegram user type

const { getDepositById, getWithdrawalById } = useDepositHistoryApi()
const { getInvoiceById } = useInvoiceApi()
const { getCheckById } = useCheckApi()
const { getAllTokens, getTokenById } = useTokenApi()
const tokenData = ref<Token | null>(null)
const tokens = ref<Token[]>([])

const formatBalance = (value: number, maxDecimals = 8): string => {
  const [integer, decimal] = value.toString().split(".");
  const formattedInteger = Number(integer).toLocaleString("en-US");
  if (!decimal || Number(decimal) === 0) return formattedInteger;
  return formattedInteger + "." + decimal.slice(0, maxDecimals);
}

const copyToClipboard = async () => {
  try {
    await navigator.clipboard.write(transaction.id)
    copy.value = true;
    setTimeout(() => {
      copy.value = false
    }, 2000)
  } catch (err) {
    alert('Failed to copy address')
    copy.value = false;
    console.error(err)
  }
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
      router.push("/history")
    })
  }
})

function getTransactionSign(tx: any) {
  switch (tx.type) {
    case 'deposit':
      return '+'
    case 'withdrawal':
      return '-'
    case 'check':
      return Number(tx.creatorTelegramId) === telegramUser.value.id ? '-' : '+'
    case 'invoice':
      return Number(tx.creatorTelegramId) === telegramUser.value.id ? '+' : '-'
    default:
      return ''
  }
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  const now = new Date()
  
  // Check if today
  if (d.toDateString() === now.toDateString()) {
    return `Today at ${d.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    })}`
  }
  
  // Check if yesterday
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) {
    return `Yesterday at ${d.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    })}`
  }
  
  // Otherwise show date
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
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

const getTransactionTypeText = computed(() => {
  if (!transaction.value) return ''
  
  const typeMap = {
    'deposit': 'Deposited funds',
    'withdrawal': 'Made a withdrawal',
    'invoice': isCreator.value ? 'Requested an invoice' : 'Paid an invoice',
    'check': isCreator.value ? 'Created a check' : 'Activated a check'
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

    if (transaction.value) {
      await fetchTokenData()
    }

  } catch (err: any) {
    console.error('Error fetching transaction:', err)
    error.value = err.message || 'Failed to fetch transaction'
  } finally {
    loading.value = false
  }
}

const fetchTokenData = async () => {
  if (!transaction.value?.token) return
  
  try {
    console.log('Fetching token data for:', transaction.value.token)
    
    // Fetch all tokens if not already fetched
    if (tokens.value.length === 0) {
      tokens.value = await getAllTokens()
    }

    // Find matching token by symbol
    const matchingToken = tokens.value.find(t => 
      t.symbol.toLowerCase() === transaction.value?.token.toLowerCase()
    )

    if (matchingToken) {
      tokenData.value = matchingToken
      tokenPrice.value = matchingToken.price || 0   // ✅ fixed
    } else {
      console.warn('Token not found:', transaction.value.token)
    }
  } catch (err) {
    console.error('Failed to fetch token data:', err)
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
.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.3s ease;
}

.fade-scale-enter-from {
  opacity: 0;
  transform: scale(0.8);
}
.fade-scale-enter-to {
  opacity: 1;
  transform: scale(1);
}

.fade-scale-leave-from {
  opacity: 1;
  transform: scale(1);
}
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(1.2);
}
</style>
