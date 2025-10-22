<template>
  <div class="flex flex-col w-full mt-4">
    <!-- Loading -->
    <div v-if="loading" class="flex flex-col items-center justify-center">
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>
    <!-- Error -->
    <div v-else-if="error" class="text-center text-red-500">
      {{ $t(error) }}
    </div>

    <!-- Transaction Details -->
    <div v-else-if="transaction" class="flex flex-col w-full">
      <!-- Icon / Type / Summary -->
      <section
        class="flex flex-col space-y-4 items-center justify-center w-full"
      >
        <!-- Icon -->
        <div
          v-if="tokenIcon"
          class="w-20 h-20 flex items-center justify-center rounded-full overflow-hidden shadow-lg"
        >
          <img
            :src="tokenIcon"
            :alt="transaction?.token"
            class="w-20 object-cover rounded-full"
          />
        </div>
        <span
          v-else
          class="text-xl font-bold w-20 h-20 flex items-center justify-center text-white rounded-full bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg"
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
          <div
            :class="transactionColorClass"
            class="flex flex-col items-center space-y-1"
          >
            <h2 class="text-2xl font-semibold tracking-wide">
              <span class="font-semibold">{{ transactionSign }}</span
              >{{ historyApi.formatAmount(transaction.amount, 8) }}
              <span class="">{{ transaction.token }}</span>
            </h2>
            <h3 class="text-sm text-[#9b9b9b]">
              ${{ historyApi.formatAmount(transaction.amount * tokenPrice, 2) }}
            </h3>
          </div>
        </div>

        <section
          class="flex flex-col items-center justify-center w-full space-y-4"
        >
          <!-- Transaction ID Row -->
          <div
            v-if="
              transaction.type === 'deposit' ||
              transaction.type === 'withdrawal'
            "
            class="flex flex-row items-center w-full justify-between overflow-hidden cursor-pointer group rounded-xl transition-colors duration-200"
            @click="copyToClipboard"
          >
            <div class="flex flex-row space-x-3 items-center">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 hover:bg-blue-700 active:bg-blue-800 text-white transition-colors duration-200 group-hover:bg-blue-700 group-active:bg-blue-600"
              >
                <UIcon name="heroicons:hashtag-16-solid" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start justify-center">
                <span class="text-xs text-[#9b9b9b]">{{
                  $t('statusAndId')
                }}</span>
                <h3 class="text-sm text-white font-bold space-y-0.5">
                  {{ historyApi.getStatusLabel(transaction.status, '') }}
                  ⚬
                  <span class="text-blue-600 font-bold"
                    >#{{ transaction.id }}</span
                  >
                </h3>
              </div>
            </div>
            <Transition name="fade-scale" mode="out-in">
              <UIcon
                :key="copyId"
                :name="copyId ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
                class="w-5 h-5 duration-200 text-blue-700 transition-text group-hover:text-white group-active:text-white"
              />
            </Transition>
          </div>

          <!-- Date Row -->
          <div
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden cursor-default rounded-xl transition-colors duration-200"
          >
            <div class="flex flex-row space-x-3 items-center">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 text-white transition-colors duration-200 hover:bg-blue-700 active:bg-blue-600"
              >
                <UIcon name="lets-icons:date-today" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start space-y-0.5 justify-center">
                <span class="text-xs text-[#9b9b9b]">{{ $t('date') }}</span>
                <h3 class="text-sm text-white font-semibold">
                  {{ formatDate(transaction.date) }}
                </h3>
              </div>
            </div>
          </div>

          <!-- Address Row -->
          <div
            v-if="
              transaction.type === 'deposit' ||
              transaction.type === 'withdrawal'
            "
            class="flex flex-row items-center w-full justify-between overflow-hidden cursor-pointer group rounded-xl transition-colors duration-200"
            @click="copyToClipboardAddress"
          >
            <div class="flex flex-row space-x-3 items-center">
              <UButton
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 hover:bg-blue-700 active:bg-blue-800 text-white transition-colors duration-200 group-hover:bg-blue-700 group-active:bg-blue-600"
              >
                <UIcon name="ic:round-call-made" class="w-6 h-6" />
              </UButton>
              <div class="flex flex-col items-start justify-center space-y-0.5">
                <span class="text-xs text-[#9b9b9b]">{{ $t('to') }}</span>
                <h3 class="text-sm text-white">
                  <span class="text-blue-600 font-semibold">{{
                    formatTxHash(transaction.address)
                  }}</span>
                </h3>
              </div>
            </div>
            <Transition name="fade-scale" mode="out-in">
              <UIcon
                :key="copyAddress"
                :name="copyAddress ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
                class="w-5 h-5 duration-200 text-blue-600 transition-text group-hover:text-white group-active:text-white"
              />
            </Transition>
          </div>

          <!-- Chain Row -->
          <div
            v-if="
              transaction.type === 'deposit' ||
              transaction.type === 'withdrawal'
            "
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden cursor-default rounded-xl transition-colors duration-200"
          >
            <div class="flex flex-row space-x-3 items-center">
              <img
                :src="chainIcon"
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 text-white transition-colors duration-200 hover:bg-blue-700 active:bg-blue-600"
              />
              <div class="flex flex-col space-y-1 items-start justify-center">
                <span class="text-xs text-[#9b9b9b]">{{ $t('chain') }}</span>
                <h3 class="text-sm text-white font-semibold">
                  {{ chainData.fullName }}
                </h3>
              </div>
            </div>
          </div>

          <!-- Amount Breakdown -->
          <div
            v-if="
              transaction.type === 'deposit' ||
              transaction.type === 'withdrawal'
            "
            class="flex flex-col items-start w-full justify-between overflow-hidden cursor-default transition-colors duration-200"
          >
            <div
              class="flex items-center flex-row space-y-4 space-x-3 relative"
            >
              <img
                :src="tokenIcon"
                alt="token"
                class="w-10 h-10 rounded-full"
              />
              <div class="flex flex-col space-y-0.5">
                <p class="text-xs text-[#9b9b9b]">{{ $t('amount') }}</p>
                <p class="font-semibold text-sm">
                  {{ historyApi.formatAmount(transaction.amount, 8) }}
                  {{ transaction.token }} (${{
                    historyApi.formatAmount(transaction.amount * tokenPrice, 2)
                  }})
                </p>
              </div>
              <!-- connecting lines -->
              <div
                class="absolute left-[1.2rem] top-[3rem] bg-[#363636] w-[2px] h-8 rounded-full"
              ></div>
              <div
                class="absolute left-[1.8rem] top-[4.3rem] rotate-90 bg-[#363636] w-[2px] h-5 rounded-full"
              ></div>
            </div>

            <!-- Fee -->
            <div class="flex items-center px-13 space-y-4 relative">
              <div class="flex flex-col">
                <p class="text-xs text-[#9b9b9b]">{{ $t('fee') }}</p>
                <p class="font-semibold text-sm">
                  {{ historyApi.formatAmount(withdrawalFee, 8) }} {{ transaction.token }} (${{
                    historyApi.formatAmount(withdrawalFee * tokenPrice, 2)
                  }})
                </p>
              </div>
              <div
                class="absolute left-[1.2rem] top-[3rem] bg-[#363636] w-[2px] h-8 rounded-full"
              ></div>
              <div
                class="absolute left-[1.8rem] top-[4.3rem] rotate-90 bg-[#363636] w-[2px] h-5 rounded-full"
              ></div>
            </div>

            <!-- Sending Amount -->
            <div class="flex items-center px-13">
              <div class="flex flex-col">
                <p class="text-xs text-[#9b9b9b]">{{ $t('youSend') }}</p>
                <p class="font-semibold text-sm">
                  {{ historyApi.formatAmount(transaction.amount - withdrawalFee, 8) }}
                  {{ transaction.token }} (${{
                    historyApi.formatAmount((transaction.amount - withdrawalFee) * tokenPrice, 2)
                  }})
                </p>
              </div>
            </div>
          </div>

          <!-- Explorer Link -->
          <a
            v-if="
              (transaction.type === 'deposit' ||
              transaction.type === 'withdrawal') && transaction.txHash
            "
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
                <span class="text-xs text-[#9b9b9b]">{{
                  $t('transaction')
                }}</span>
                <h3 class="text-sm text-white">
                  <span class="text-blue-600 font-semibold flex flex-row"
                    >{{ formatTxHash(transaction.txHash) }}
                    <UIcon
                      name="mi:arrow-right-up"
                      class="w-4 h-4 flex self-center justify-self-center"
                  /></span>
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
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useHistoryStore } from '@/stores/useHistoryStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useHistoryApi, type TransactionUI } from '@/composables/useHistoryApi'
import { useI18n } from 'vue-i18n'

const route = useRoute()
const router = useRouter()
const historyStore = useHistoryStore()
const tokenStore = useTokenStore()
const historyApi = useHistoryApi()
const { t: $t, locale } = useI18n()

const transaction = ref<TransactionUI | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const copyId = ref(false)
const copyAddress = ref(false)

const telegramUser = ref<any>(
  JSON.parse(localStorage.getItem('telegramUser') || 'null')
)
// Chain explorers mapping
const chainExplorers: Record<string, string> = {
  ETH: 'https://etherscan.io/tx/',
  ETHEREUM: 'https://etherscan.io/tx/',
  BEP20: 'https://bscscan.com/tx/',
  BNB_SMART_CHAIN: 'https://bscscan.com/tx/',
  BINANCE_SMART_CHAIN: 'https://bscscan.com/tx/',
  TRON: 'https://tronscan.io/#/tx/',
  TRX: 'https://tronscan.io/#/tx/',
  TON: 'https://tonviewer.com/',
  MATIC: 'https://polygonscan.com/tx/',
  POLYGON: 'https://polygonscan.com/tx/',
  ARB: 'https://arbiscan.io/tx/',
  ARBITRUM: 'https://arbiscan.io/tx/',
  OP: 'https://optimistic.etherscan.io/tx/',
  OPTIMISM: 'https://optimistic.etherscan.io/tx/',
  AVAX: 'https://snowtrace.io/tx/',
  AVALANCHE: 'https://snowtrace.io/tx/',
  BASE: 'https://basescan.org/tx/',
  FTM: 'https://ftmscan.com/tx/',
  FANTOM: 'https://ftmscan.com/tx/',
  CELO: 'https://celoscan.io/tx/',
  GNOSIS: 'https://gnosisscan.io/tx/',
  NEAR: 'https://nearblocks.io/tx/',
  SOL: 'https://solscan.io/account/',
  SOLANA: 'https://solscan.io/account/',
  ZKSYNC: 'https://explorer.zksync.io/tx/',
  SCROLL: 'https://scrollscan.com/tx/',
  LINEA: 'https://lineascan.build/tx/',
  MANTLE: 'https://mantlescan.xyz/tx/',
  BLAST: 'https://blastscan.io/tx/',
  METIS: 'https://andromeda-explorer.metis.io/tx/',
  AURORA: 'https://explorer.aurora.dev/tx/',
  GOERLI: 'https://goerli.etherscan.io/tx/',
  SEPOLIA: 'https://sepolia.etherscan.io/tx/',
  MUMBAI: 'https://mumbai.polygonscan.com/tx/',
  BSCTEST: 'https://testnet.bscscan.com/tx/',
  ARBSEPOLIA: 'https://sepolia.arbiscan.io/tx/',
  OPSEPOLIA: 'https://sepolia-optimism.etherscan.io/tx/',
}

// Computed properties from stores
const tokenData = computed(() => {
  if (!transaction.value?.token) return null
  return tokenStore.getToken(transaction.value.token)
})

const tokenPrice = computed(() => tokenData.value?.price || 0)
const withdrawalFee = computed(() => tokenData.value?.withdrawalFee || 0)

const chainData = computed(() => {
  if (!transaction.value?.chain) return null
  return tokenStore.getChainByName(transaction.value.chain, transaction.value.token)
})

const tokenIcon = computed(() => {
  if (!transaction.value?.token) return null
  return tokenStore.getTokenIcon(transaction.value.token)
})

const chainIcon = computed(() => {
  if (!transaction.value?.chain) return '/chain/default-chain.png'
  return tokenStore.getChainIcon(transaction.value.chain)
})

const explorerUrl = computed(() => {
  if (!transaction.value?.chain || !transaction.value?.txHash) return '#'
  const key = transaction.value.chain.toUpperCase().trim().replace(/\s+/g, '')
  const base = chainExplorers[key]

  if (base) {
    return `${base}${transaction.value.txHash}`
  }

  return `https://www.google.com/search?q=${encodeURIComponent(
    `${transaction.value.chain} explorer ${transaction.value.txHash}`
  )}`
})

const isCreator = computed(() => {
  if (!transaction.value || !telegramUser.value) return false
  return (
    ['invoice', 'check'].includes(transaction.value.type) &&
    transaction.value.creatorTelegramId === telegramUser.value.id
  )
})

const getTransactionTypeText = computed(() => {
  if (!transaction.value) return ''

  const typeMap: Record<string, string> = {
    deposit: $t('depositedFunds'),
    withdrawal: $t('madeAWithdrawal'),
    invoice: isCreator.value ? $t('requestedAnInvoice') : $t('paidAnInvoice'),
    check: isCreator.value ? $t('createdACheck') : $t('activatedACheck'),
  }

  return typeMap[transaction.value.type] || 'Unknown'
})

const transactionSign = computed(() => {
  if (!transaction.value) return ''
  return historyApi.getTransactionSign(transaction.value, telegramUser.value?.id)
})

const transactionColorClass = computed(() => {
  if (!transaction.value) return 'text-white'
  return historyApi.getTransactionColor(transaction.value, telegramUser.value?.id)
})

// Utility functions
const formatTxHash = (hash?: string) =>
  hash ? `${hash.slice(0, 6)}...${hash.slice(-4)}` : ''

const copyToClipboard = async () => {
  if (!transaction.value?.id) return
  try {
    await navigator.clipboard.writeText(transaction.value.id.toString())
    copyId.value = true
    setTimeout(() => (copyId.value = false), 2000)
  } catch (err: any) {
    console.error('Clipboard error:', err)
    alert('Failed to copy transaction ID')
  }
}

const copyToClipboardAddress = async () => {
  if (!transaction.value?.address) return
  try {
    await navigator.clipboard.writeText(transaction.value.address)
    copyAddress.value = true
    setTimeout(() => (copyAddress.value = false), 2000)
  } catch (err: any) {
    console.error('Clipboard error:', err)
    alert('Failed to copy address')
  }
}

function formatDate(dateStr: string) {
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
    return `${$t('todayAt')} ${formatTime(d)}`
  }

  // Yesterday
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) {
    return `${$t('yesterdayAt')} ${formatTime(d)}`
  }

  // Otherwise
  const options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }

  const parts = new Intl.DateTimeFormat(locale.value, options).formatToParts(d)

  const formatted = parts
    .map((part) => {
      if (part.type === 'month') {
        return part.value.charAt(0).toUpperCase() + part.value.slice(1)
      }
      return part.value
    })
    .join('')

  return formatted
}

async function fetchTransaction() {
  loading.value = true
  error.value = null

  try {
    const idParam = route.params.id
    const type = route.query.type as 'deposit' | 'withdrawal' | 'invoice' | 'check'

    if (!idParam || !type) {
      throw new Error('Transaction ID or type not found')
    }

    // Fetch tokens if not already loaded
    if (!tokenStore.hasTokens) {
      await tokenStore.fetchTokens()
    }

    // Use the store's method to fetch transaction details
    const txData = await historyStore.fetchTransactionDetails(idParam, type, { force: true })

    if (!txData) {
      throw new Error('Transaction not found')
    }

    transaction.value = txData

    // Fetch token data and chains
    if (transaction.value.token) {
      const token = tokenStore.getToken(transaction.value.token)
      if (!token) {
        await tokenStore.fetchTokens({ force: true })
      }

      if (transaction.value.chain) {
        await tokenStore.fetchChains(transaction.value.token)
        console.log('Chains loaded:', tokenStore.getTokenChains(transaction.value.token))
      }
    }

  } catch (err: any) {
    console.error('Error fetching transaction:', err)
    error.value = err.message || 'Failed to fetch transaction'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await fetchTransaction()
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