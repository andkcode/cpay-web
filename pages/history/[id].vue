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
          v-if="tokenData?.imageBase64 && tokenData?.imageType"
          class="w-20 h-20 flex items-center justify-center rounded-full overflow-hidden shadow-lg"
        >
          <img
            :src="`data:${tokenData.imageType};base64,${tokenData.imageBase64}`"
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
            :class="
              getTransactionSign(transaction) === '-'
                ? 'text-white'
                : 'text-green-500'
            "
            class="flex flex-col items-center space-y-1"
          >
            <h2 class="text-2xl font-semibold tracking-wide">
              <span class="font-semibold">{{
                getTransactionSign(transaction)
              }}</span
              >{{ transaction.amount }}
              <span class="">{{ transaction.token }}</span>
            </h2>
            <h3 class="text-sm text-[#9b9b9b]">
              ${{ formatBalance(transaction.amount * tokenPrice) }}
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
            class="flex flex-row items-center w-full justify-between overflow-hidden cursor-pointer group rounded-xl transition-colors duration-200 group"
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
                  {{ $t('status.' + transaction.status) }}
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

          <div
            v-if="
              transaction.type === 'deposit' ||
              transaction.type === 'withdrawal'
            "
            class="flex flex-row items-center w-full justify-between space-x-2 overflow-hidden cursor-default rounded-xl transition-colors duration-200"
          >
            <div class="flex flex-row space-x-3 items-center">
              <img
                :src="
                  chainData?.imageBase64 && chainData?.imageType
                    ? `data:${chainData.imageType};base64,${chainData.imageBase64}`
                    : chainImage
                "
                class="flex items-center justify-center rounded-full w-10 h-10 bg-blue-800 text-white transition-colors duration-200 hover:bg-blue-700 active:bg-blue-600"
              />
              <div class="flex flex-col space-y-0.5 items-start justify-center">
                <span class="text-xs text-[#9b9b9b]">{{ $t('chain') }}</span>
                <h3 class="text-sm text-white font-semibold">
                  {{ chainFullName }}
                </h3>
              </div>
            </div>
          </div>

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
                :src="
                  tokenData?.imageBase64 && tokenData?.imageType
                    ? `data:${tokenData.imageType};base64,${tokenData.imageBase64}`
                    : tokenImage
                "
                alt="token"
                class="w-10 h-10 rounded-full"
              />
              <div class="flex flex-col space-y-0.5">
                <p class="text-xs text-[#9b9b9b]">{{ $t('amount') }}</p>
                <p class="font-semibold text-sm">
                  {{ formatBalance(transaction.amount) }}
                  {{ transaction.token }} (${{
                    formatBalance(transaction.amount * tokenPrice)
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
                  {{ withdrawalFee }} {{ transaction.token }} (${{
                    formatBalance(tokenPrice)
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
                  {{ formatBalance(transaction.amount - withdrawalFee) }}
                  {{ transaction.token }} (${{
                    formatBalance(
                      transaction.amount - withdrawalFee * tokenPrice
                    )
                  }})
                </p>
              </div>
            </div>
          </div>

          <a
            v-if="
              transaction.type === 'deposit' ||
              transaction.type === 'withdrawal'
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
import { useDepositHistoryApi } from '@/composables/useDepositHistoryApi'
import { useInvoiceApi } from '@/composables/useInvoiceApi'
import { useCheckApi } from '@/composables/useCheckApi'
import { useTokenApi } from '@/composables/useTokenApi'

interface TransactionUI {
  id: number | string
  amount: number
  token: string
  chain: string
  publicId?: string
  usdAmount?: number
  date: string
  status: string
  address: string
  type: 'deposit' | 'withdrawal' | 'invoice' | 'check'
  creatorTelegramId?: number
  activatedByTelegramId?: number
  activatedByUsername?: string
  txHash?: string
}

const chainExplorers: Record<string, string> = {
  // 🔹 Mainnets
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

const explorerUrl = computed(() => {
  if (!transaction.value) return '#'
  const key = transaction.value.chain.toUpperCase().trim().replace(/\s+/g, '')
  const base = chainExplorers[key]

  if (base && transaction.value.txHash) {
    return `${base}${transaction.value.txHash}`
  }

  return `https://www.google.com/search?q=${encodeURIComponent(
    `${transaction.value.chain} explorer ${transaction.value.txHash}`
  )}`
})

declare global {
  interface Window {
    Telegram: any
  }
}

const route = useRoute()
const router = useRouter()
const transaction = ref<TransactionUI | null>(null)
const loading = ref(true)
const withdrawalFee = ref(0)
const tokenPrice = ref(0)
const chainFullName = ref('')
const copyId = ref(false)
const copyAddress = ref(false)
const error = ref<string | null>(null)
const telegramUser = ref<any>(
  JSON.parse(localStorage.getItem('telegramUser') || 'null')
) // Replace 'any' with your Telegram user type

const { getDepositById, getWithdrawalById } = useDepositHistoryApi()
const { getInvoiceById } = useInvoiceApi()
const { getCheckById } = useCheckApi()
const { getAllTokens, getTokenById, getChainsForToken } = useTokenApi()
const tokenData = ref<Token | null>(null)
const tokens = ref<Token[]>([])
const chainData = ref<any>(null)
const chains = ref<any[]>([])

const formatBalance = (value: number, maxDecimals = 8): string => {
  if (!value) return '0'

  // Round to maxDecimals without trailing zeros
  const rounded = value.toFixed(maxDecimals).replace(/\.?0+$/, '')

  // Add thousand separators
  const [integer, decimal] = rounded.split('.')
  const formattedInteger = Number(integer).toLocaleString('en-US')
  return decimal ? `${formattedInteger}.${decimal}` : formattedInteger
}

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
const formatTxHash = (hash?: string) =>
  hash ? `${hash.slice(0, 6)}...${hash.slice(-4)}` : ''

onMounted(async () => {
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp

    WebApp.ready() // mark WebApp as ready
    WebApp.expand() // optional: expand to full height

    // Show the back button in the Telegram header
    WebApp.BackButton.show()

    // Handle the back button click
    WebApp.BackButton.onClick(() => {
      // or whatever token you want to use
      router.push('/history')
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
  const { locale, t } = useI18n()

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

  // Otherwise — use formatToParts to capitalize month only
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
        // Capitalize month only
        return part.value.charAt(0).toUpperCase() + part.value.slice(1)
      }
      return part.value
    })
    .join('')

  return formatted
}

const isCreator = computed(() => {
  console.log('Transaction:', transaction.value)
  console.log('Telegram User:', telegramUser.value)
  console.log('Creator ID:', transaction.value?.creatorTelegramId)
  console.log('Activator ID:', transaction.value?.activatedByTelegramId)
  console.log('Activator Username:', transaction.value?.activatedByUsername)

  if (!transaction.value || !telegramUser.value) return false

  return (
    ['invoice', 'check'].includes(transaction.value.type) &&
    transaction.value.creatorTelegramId === telegramUser.value.id
  )
})

const getTransactionTypeText = computed(() => {
  if (!transaction.value) return ''

  const typeMap = {
    deposit: $t('depositedFunds'),
    withdrawal: $t('madeAWithdrawal'),
    invoice: isCreator.value ? $t('requestedAnInvoice') : $t('paidAnInvoice'),
    check: isCreator.value ? $t('createdACheck') : $t('activatedACheck'),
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
            chain: res.data.chain,
            usdAmount: res.data.usdValue ?? 0,
            date: res.data.createdAt || new Date().toISOString(),
            status: (res.data.status || 'unknown').toLowerCase(),
            address: res.data.depositAddress || '',
            type: 'deposit',
            txHash: res.data.txHash,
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
            chain: res.data.chain,
            token: res.data.token || '',
            usdAmount: res.data.usdValue ?? 0,
            date: res.data.createdAt || new Date().toISOString(),
            status: (res.data.status || 'unknown').toLowerCase(),
            address: res.data.destinationAddress || '',
            type: 'withdrawal',
            txHash: res.data.txHash,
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
            chain: res.data.chain,
            usdAmount: res.data.usdAmount ?? 0,
            date: res.data.createdAt || new Date().toISOString(),
            status: (res.data.status || 'unknown').toLowerCase(),
            address: res.data.publicId || '',
            creatorTelegramId: res.data.creatorTelegramId,
            activatedByTelegramId: res.data.activatedByTelegramId,
            activatedByUsername: res.data.activatedByUsername,
            type: 'invoice',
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
            chain: res.data.chain,
            token: res.data.token || '',
            usdAmount: res.data.usdAmount ?? 0,
            date: res.data.createdAt || new Date().toISOString(),
            status: (res.data.status || 'unknown').toLowerCase(),
            address: res.data.publicId || '',
            creatorTelegramId: res.data.creatorTelegramId,
            activatedByTelegramId: res.data.activatedByTelegramId,
            activatedByUsername: res.data.activatedByUsername,
            type: 'check',
          }
        }
        break
      }
      default:
        throw new Error('Invalid transaction type')
    }

    if (transaction.value) {
      await fetchTokenData()
      await fetchChainData()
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
    const matchingToken = tokens.value.find(
      (t) => t.symbol.toLowerCase() === transaction.value?.token.toLowerCase()
    )

    if (matchingToken) {
      tokenData.value = matchingToken
      tokenPrice.value = matchingToken.price || 0
      withdrawalFee.value = matchingToken.withdrawalFee || 0
    } else {
      console.warn('Token not found:', transaction.value.token)
    }
  } catch (err) {
    console.error('Failed to fetch token data:', err)
  }
}

const fetchChainData = async () => {
  if (!transaction.value?.chain) return

  try {
    console.log('Fetching chain data for:', transaction.value.chain)

    // Fetch all chains if not already fetched
    if (chains.value.length === 0) {
      chains.value = await getChainsForToken(transaction.value.token)
    }

    const matchingChain = chains.value.find(
      (c) =>
        c.name?.toLowerCase() === transaction.value?.chain.toLowerCase() ||
        c.symbol?.toLowerCase() === transaction.value?.chain.toLowerCase()
    )

    if (matchingChain) {
      chainData.value = matchingChain
      chainFullName.value = matchingChain.fullName
    } else {
      console.warn('Chain not found:', transaction.value.chain)
      chainData.value = null
    }
  } catch (err) {
    console.error('Failed to fetch chain data:', err)
    chainData.value = null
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
