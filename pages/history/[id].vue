<template>
  <div class="flex flex-col w-full mt-4">
    <!-- Loading -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center py-8">
      <Spinner />
      <span class="text-gray-400 mt-2">{{ $t('loading') }}</span>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="flex flex-col items-center text-center py-4">
      <p class="text-red-500 mb-3">{{ $t(error) }}</p>
      <button
        @click="retryLoad"
        class="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
      >
        {{ $t('retry') }}
      </button>
    </div>

    <!-- Transaction Details -->
    <div v-else-if="transaction" class="flex flex-col w-full">
      <!-- Icon / Type / Summary -->
      <section class="flex flex-col space-y-4 items-center justify-center w-full">
        <!-- Token Icon -->
        <div class="w-20 h-20 flex items-center justify-center rounded-full overflow-hidden shadow-lg">
          <img
            v-if="tokenImage"
            :src="tokenImage"
            :alt="transaction.token"
            class="w-20 h-20 object-cover rounded-full"
            @error="handleTokenImageError"
          />
          <span
            v-else
            class="text-xl font-bold w-20 h-20 flex items-center justify-center text-white rounded-full bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg"
          >
            {{ transaction.token || '?' }}
          </span>
        </div>

        <!-- Transaction Info -->
        <div class="flex flex-col items-center space-y-1">
          <!-- Type -->
          <h1 class="text-base font-normal text-white">
            {{ transactionTypeText }}
          </h1>

          <!-- Amount -->
          <div
            :class="transactionSign === '-' ? 'text-white' : 'text-green-500'"
            class="flex flex-col items-center space-y-1"
          >
            <h2 class="text-2xl font-semibold tracking-wide">
              <span class="font-semibold">{{ transactionSign }}</span
              >{{ formatBalance(transaction.amount, 8) }}
              <span>{{ transaction.token }}</span>
            </h2>
            <h3 class="text-sm text-[#9b9b9b]">
              ${{ formatBalance(usdValue, 2) }}
            </h3>
          </div>
        </div>

        <section class="flex flex-col items-center justify-center w-full space-y-4">
          <!-- Transaction ID Row -->
          <TransactionsHistory
            v-if="isBlockchainTx"
            icon="heroicons:hashtag-16-solid"
            :label="$t('statusAndId')"
            clickable
            @click="copyToClipboard(transaction.id.toString())"
          >
            <template #value>
              {{ $t('status.' + transaction.status) }} ⚬
              <span class="text-blue-600 font-bold">#{{ transaction.id }}</span>
            </template>
            <template #action>
              <Transition name="fade-scale" mode="out-in">
                <UIcon
                  :key="copiedStates.id"
                  :name="copiedStates.id ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
                  class="w-5 h-5 duration-200 text-blue-700 transition-text"
                />
              </Transition>
            </template>
          </TransactionsHistory>

          <!-- Date Row -->
          <TransactionsHistory icon="lets-icons:date-today" :label="$t('date')">
            <template #value>
              {{ formatDate(transaction.date) }}
            </template>
          </TransactionsHistory>

          <!-- Address Row -->
          <TransactionsHistory
            v-if="isBlockchainTx && transaction.address"
            icon="ic:round-call-made"
            :label="$t('to')"
            clickable
            @click="copyToClipboard(transaction.address)"
          >
            <template #value>
              <span class="text-blue-600 font-semibold">
                {{ formatTxHash(transaction.address) }}
              </span>
            </template>
            <template #action>
              <Transition name="fade-scale" mode="out-in">
                <UIcon
                  :key="copiedStates.address"
                  :name="copiedStates.address ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
                  class="w-5 h-5 duration-200 text-blue-600 transition-text"
                />
              </Transition>
            </template>
          </TransactionsHistory>

          <!-- Chain Row -->
          <TransactionsHistory v-if="isBlockchainTx && chainData" :label="$t('chain')">
            <template #icon>
              <img
                :src="chainImage"
                :alt="chainData.fullName"
                class="w-10 h-10 rounded-full object-cover"
                @error="handleChainImageError"
              />
            </template>
            <template #value>
              {{ chainData.fullName }}
            </template>
          </TransactionsHistory>

          <!-- Amount Breakdown (for withdrawals) -->
          <div
            v-if="transaction.type === 'withdrawal'"
            class="flex flex-col items-start w-full space-y-4"
          >
            <!-- Amount -->
            <div class="flex items-center space-x-3 relative">
              <img :src="tokenImage" :alt="transaction.token" class="w-10 h-10 rounded-full" />
              <div class="flex flex-col space-y-0.5">
                <p class="text-xs text-[#9b9b9b]">{{ $t('amount') }}</p>
                <p class="font-semibold text-sm">
                  {{ formatBalance(transaction.amount, 8) }} {{ transaction.token }}
                  (${{ formatBalance(usdValue, 2) }})
                </p>
              </div>
              <div class="absolute left-[1.2rem] top-[3rem] bg-[#363636] w-[2px] h-8 rounded-full"></div>
              <div class="absolute left-[1.8rem] top-[4.3rem] rotate-90 bg-[#363636] w-[2px] h-5 rounded-full"></div>
            </div>

            <!-- Fee -->
            <div class="flex items-center px-13 space-y-4 relative">
              <div class="flex flex-col">
                <p class="text-xs text-[#9b9b9b]">{{ $t('fee') }}</p>
                <p class="font-semibold text-sm">
                  {{ formatBalance(withdrawalFee, 8) }} {{ transaction.token }}
                  (${{ formatBalance(withdrawalFee * tokenPrice, 2) }})
                </p>
              </div>
              <div class="absolute left-[1.2rem] top-[3rem] bg-[#363636] w-[2px] h-8 rounded-full"></div>
              <div class="absolute left-[1.8rem] top-[4.3rem] rotate-90 bg-[#363636] w-[2px] h-5 rounded-full"></div>
            </div>

            <!-- You Send -->
            <div class="flex items-center px-13">
              <div class="flex flex-col">
                <p class="text-xs text-[#9b9b9b]">{{ $t('youSend') }}</p>
                <p class="font-semibold text-sm">
                  {{ formatBalance(transaction.amount - withdrawalFee, 8) }} {{ transaction.token }}
                  (${{ formatBalance((transaction.amount - withdrawalFee) * tokenPrice, 2) }})
                </p>
              </div>
            </div>
          </div>

          <!-- Explorer Link -->
          <a
            v-if="isBlockchainTx && transaction.txHash"
            target="_blank"
            :href="explorerUrl"
            class="flex flex-row items-center w-full justify-between overflow-hidden cursor-pointer group rounded-xl transition-colors duration-200"
          >
            <div class="flex flex-row space-x-3 items-center">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 hover:bg-blue-700 active:bg-blue-800 text-white transition-colors duration-200 group-hover:bg-blue-700 group-active:bg-blue-600"
              >
                <UIcon name="mynaui:bitcoin" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start justify-center space-y-0.5">
                <span class="text-xs text-[#9b9b9b]">{{ $t('transaction') }}</span>
                <h3 class="text-sm text-white">
                  <span class="text-blue-600 font-semibold flex flex-row items-center">
                    {{ formatTxHash(transaction.txHash) }}
                    <UIcon name="mi:arrow-right-up" class="w-4 h-4 ml-1" />
                  </span>
                </h3>
              </div>
            </div>
          </a>
        </section>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import Spinner from '@/components/Spinner.vue'
import TransactionsHistory from '@/components/TransactionsHistory.vue'
import { useHistoryStore } from '@/stores/useHistoryStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useAuthStore } from '@/stores/useAuthStore'
import type { Transaction } from '@/stores/useHistoryStore'
import type { Token, Chain } from '@/stores/useTokenStore'

// Router & i18n
const route = useRoute()
const router = useRouter()
const { locale, t } = useI18n()

// Stores
const historyStore = useHistoryStore()
const tokenStore = useTokenStore()
const authStore = useAuthStore()

// Reactive refs
const { user } = storeToRefs(authStore)

// Local state
const transaction = ref<Transaction | null>(null)
const tokenData = ref<Token | null>(null)
const chainData = ref<Chain | null>(null)
const isLoading = ref(true)
const error = ref<string | null>(null)
const copiedStates = ref({
  id: false,
  address: false,
})

// Telegram cleanup
let telegramCleanup: (() => void) | null = null

/**
 * Computed: Is blockchain transaction (deposit/withdrawal)
 */
const isBlockchainTx = computed(() => {
  return transaction.value?.type === 'deposit' || transaction.value?.type === 'withdrawal'
})

/**
 * Computed: Transaction sign (+ or -)
 */
const transactionSign = computed(() => {
  if (!transaction.value) return ''
  
  const tx = transaction.value
  switch (tx.type) {
    case 'deposit':
      return '+'
    case 'withdrawal':
      return '-'
    case 'check':
      return tx.creatorTelegramId === user.value?.id ? '-' : '+'
    case 'invoice':
      return tx.creatorTelegramId === user.value?.id ? '+' : '-'
    default:
      return ''
  }
})

/**
 * Computed: Is current user the creator
 */
const isCreator = computed(() => {
  if (!transaction.value || !user.value) return false
  return (
    ['invoice', 'check'].includes(transaction.value.type) &&
    transaction.value.creatorTelegramId === user.value.id
  )
})

/**
 * Computed: Transaction type text
 */
const transactionTypeText = computed(() => {
  if (!transaction.value) return ''

  const typeMap: Record<string, string> = {
    deposit: t('depositedFunds'),
    withdrawal: t('madeAWithdrawal'),
    invoice: isCreator.value ? t('requestedAnInvoice') : t('paidAnInvoice'),
    check: isCreator.value ? t('createdACheck') : t('activatedACheck'),
  }

  return typeMap[transaction.value.type] || 'Unknown'
})

/**
 * Computed: Token price
 */
const tokenPrice = computed(() => tokenData.value?.price || 0)

/**
 * Computed: Withdrawal fee
 */
const withdrawalFee = computed(() => tokenData.value?.withdrawalFee || 0)

/**
 * Computed: USD value
 */
const usdValue = computed(() => {
  if (!transaction.value) return 0
  return transaction.value.amount * tokenPrice.value
})

/**
 * Computed: Token image
 */
const tokenImage = computed(() => {
  if (!tokenData.value) return null
  if (tokenData.value.imageBase64 && tokenData.value.imageType) {
    return `data:${tokenData.value.imageType};base64,${tokenData.value.imageBase64}`
  }
  return null
})

/**
 * Computed: Chain image
 */
const chainImage = computed(() => {
  if (!chainData.value) return '/images/default-chain.png'
  if (chainData.value.imageBase64 && chainData.value.imageType) {
    return `data:${chainData.value.imageType};base64,${chainData.value.imageBase64}`
  }
  return '/images/default-chain.png'
})

/**
 * Computed: Explorer URL
 */
const explorerUrl = computed(() => {
  if (!transaction.value || !transaction.value.txHash) return '#'
  
  const chainExplorers: Record<string, string> = {
    ETH: 'https://etherscan.io/tx/',
    ETHEREUM: 'https://etherscan.io/tx/',
    BEP20: 'https://bscscan.com/tx/',
    BSC: 'https://bscscan.com/tx/',
    TRON: 'https://tronscan.io/#/tx/',
    TRX: 'https://tronscan.io/#/tx/',
    TON: 'https://tonviewer.com/',
    POLYGON: 'https://polygonscan.com/tx/',
    MATIC: 'https://polygonscan.com/tx/',
    ARBITRUM: 'https://arbiscan.io/tx/',
    ARB: 'https://arbiscan.io/tx/',
    OPTIMISM: 'https://optimistic.etherscan.io/tx/',
    OP: 'https://optimistic.etherscan.io/tx/',
    AVALANCHE: 'https://snowtrace.io/tx/',
    AVAX: 'https://snowtrace.io/tx/',
    BASE: 'https://basescan.org/tx/',
    SOLANA: 'https://solscan.io/account/',
    SOL: 'https://solscan.io/account/',
  }

  const key = transaction.value.chain.toUpperCase().trim().replace(/\s+/g, '_')
  const base = chainExplorers[key]

  if (base) {
    return `${base}${transaction.value.txHash}`
  }

  return `https://www.google.com/search?q=${encodeURIComponent(
    `${transaction.value.chain} explorer ${transaction.value.txHash}`
  )}`
})

/**
 * Format balance
 */
const formatBalance = (value: number, maxDecimals = 8): string => {
  if (!value || value === 0) return '0'

  const rounded = value.toFixed(maxDecimals).replace(/\.?0+$/, '')
  const [integer, decimal] = rounded.split('.')
  const formattedInteger = Number(integer).toLocaleString('en-US')
  return decimal ? `${formattedInteger}.${decimal}` : formattedInteger
}

/**
 * Format transaction hash
 */
const formatTxHash = (hash?: string) => {
  if (!hash) return ''
  return `${hash.slice(0, 6)}...${hash.slice(-4)}`
}

/**
 * Format date
 */
const formatDate = (dateStr: string) => {
  const d = new Date(dateStr)
  const now = new Date()

  const formatTime = (date: Date) =>
    date.toLocaleTimeString(locale.value, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })

  // Today
  if (d.toDateString() === now.toDateString()) {
    return `${t('todayAt')} ${formatTime(d)}`
  }

  // Yesterday
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) {
    return `${t('yesterdayAt')} ${formatTime(d)}`
  }

  // Format date
  const options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }

  const parts = new Intl.DateTimeFormat(locale.value, options).formatToParts(d)
  return parts
    .map((part) => {
      if (part.type === 'month') {
        return part.value.charAt(0).toUpperCase() + part.value.slice(1)
      }
      return part.value
    })
    .join('')
}

/**
 * Copy to clipboard
 */
const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    
    // Determine which state to update
    if (text === transaction.value?.id.toString()) {
      copiedStates.value.id = true
      setTimeout(() => (copiedStates.value.id = false), 2000)
    } else if (text === transaction.value?.address) {
      copiedStates.value.address = true
      setTimeout(() => (copiedStates.value.address = false), 2000)
    }
  } catch (err) {
    console.error('Clipboard error:', err)
  }
}

/**
 * Handle image errors
 */
const handleTokenImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  target.style.display = 'none'
}

const handleChainImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  target.src = '/images/default-chain.png'
}

/**
 * Fetch transaction data
 */
const fetchTransaction = async () => {
  isLoading.value = true
  error.value = null

  try {
    const idParam = route.params.id
    const type = route.query.type as string

    if (!idParam || !type) {
      throw new Error('Transaction ID or type not found')
    }

    // Fetch transaction from store
    let tx: Transaction | null = null

    if (type === 'deposit' || type === 'withdrawal') {
      tx = await historyStore.fetchTransactionById(Number(idParam), type)
    } else if (type === 'invoice' || type === 'check') {
      tx = await historyStore.fetchTransactionById(idParam.toString(), type)
    }

    if (!tx) {
      throw new Error('Transaction not found')
    }

    transaction.value = tx

    // Fetch token data
    await fetchTokenData()

    // Fetch chain data if blockchain tx
    if (isBlockchainTx.value) {
      await fetchChainData()
    }
  } catch (err: any) {
    console.error('Error fetching transaction:', err)
    error.value = err.message || 'Failed to fetch transaction'
  } finally {
    isLoading.value = false
  }
}

/**
 * Fetch token metadata
 */
const fetchTokenData = async () => {
  if (!transaction.value?.token) return

  try {
    const token = tokenStore.getTokenBySymbol(transaction.value.token)
    if (token) {
      tokenData.value = token
    } else {
      // Fetch from API if not in cache
      await tokenStore.fetchTokens()
      tokenData.value = tokenStore.getTokenBySymbol(transaction.value.token) || null
    }
  } catch (err) {
    console.error('Failed to fetch token data:', err)
  }
}

/**
 * Fetch chain metadata
 */
const fetchChainData = async () => {
  if (!transaction.value?.chain || !transaction.value?.token) return

  try {
    const chains = await tokenStore.fetchChainsForToken(transaction.value.token)
    const chain = chains.find(
      (c) =>
        c.name.toLowerCase() === transaction.value?.chain.toLowerCase() ||
        c.symbol.toLowerCase() === transaction.value?.chain.toLowerCase()
    )
    chainData.value = chain || null
  } catch (err) {
    console.error('Failed to fetch chain data:', err)
  }
}

/**
 * Retry loading
 */
const retryLoad = async () => {
  await fetchTransaction()
}

/**
 * Setup Telegram WebApp
 */
const setupTelegramWebApp = () => {
  if (typeof window === 'undefined' || !window.Telegram?.WebApp) return

  const WebApp = window.Telegram.WebApp
  WebApp.ready()
  WebApp.expand()
  WebApp.BackButton.show()

  const handleBack = () => {
    router.push('/history')
  }

  WebApp.BackButton.onClick(handleBack)

  telegramCleanup = () => {
    WebApp.BackButton.offClick(handleBack)
    WebApp.BackButton.hide()
  }
}

/**
 * Component Mount
 */
onMounted(async () => {
  setupTelegramWebApp()
  await fetchTransaction()
})

/**
 * Component Unmount
 */
onUnmounted(() => {
  if (telegramCleanup) {
    telegramCleanup()
  }
})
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