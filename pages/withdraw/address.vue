<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full pb-20">
    <!-- Loading State -->
    <div v-if="isInitializing" class="flex flex-col items-center justify-center w-full py-12">
      <Spinner />
      <span class="text-[#9b9b9b] mt-2">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="initError" class="text-red-500 text-center py-4 px-4">
      <p>{{ initError }}</p>
      <button
        @click="retryInit"
        class="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        {{ $t('retry') }}
      </button>
    </div>

    <!-- Main Content -->
    <section v-else class="w-full rounded-lg flex flex-col space-y-4">
      <!-- Token Selection -->
      <UButton
        class="flex bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent px-0 py-0 text-white flex-row items-center justify-between w-full"
        :to="`/withdraw?back=${encodeURIComponent(route.fullPath)}`"
      >
        <div class="flex flex-row items-start justify-center">
          <img
            v-if="tokenImage"
            :src="tokenImage"
            :alt="selectedToken?.name"
            class="w-10 rounded-full h-10 mr-4 object-cover"
          />
          <div
            v-else
            class="w-10 h-10 mr-4 rounded-full bg-[#2c2c2c] flex items-center justify-center"
          >
            <span class="text-xs text-[#9b9b9b]">{{ tokenSymbol }}</span>
          </div>
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ selectedToken?.name || tokenSymbol }}</h3>
            <div class="flex justify-center">
              <p class="flex items-center gap-1 text-blue-600 text-sm">
                {{ $t('changeAsset') }}
                <UIcon name="mingcute:right-line" class="text-[0.8rem]" />
              </p>
            </div>
          </div>
        </div>
        <div class="flex flex-col space-y-1 items-end justify-center">
          <p class="font-semibold text-white">
            {{ formatBalance(availableBalance) }} {{ tokenSymbol }}
          </p>
          <p class="text-[#9b9b9b] text-sm">
            ${{ formatBalance(availableBalance * tokenPrice, 2) }}
          </p>
        </div>
      </UButton>

      <!-- Chain Selection -->
      <UButton
        class="flex px-0 py-0 bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent text-white flex-row items-center justify-between w-full"
        :to="`/withdraw/chain?token=${tokenSymbol}&back=${encodeURIComponent(route.fullPath)}`"
      >
        <div class="flex flex-row items-center justify-center">
          <img
            v-if="chainImage"
            :src="chainImage"
            :alt="selectedChain?.fullName"
            class="w-10 rounded-full h-10 mr-4 object-cover"
          />
          <div
            v-else
            class="w-10 h-10 mr-4 rounded-full bg-[#2c2c2c] flex items-center justify-center"
          >
            <span class="text-xs text-[#9b9b9b]">{{ chainSymbol }}</span>
          </div>
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ selectedChain?.fullName || chainSymbol }}</h3>
            <div class="flex justify-center">
              <p class="flex items-center gap-1 text-blue-600 text-sm">
                {{ $t('changeNetwork') }}
                <UIcon name="mingcute:right-line" class="text-[0.8rem]" />
              </p>
            </div>
          </div>
        </div>
        <div class="flex flex-col space-y-0.5 items-end justify-center">
          <p class="font-semibold text-white">
            {{ withdrawalFee }} {{ tokenSymbol }}
          </p>
          <p class="text-[#9b9b9b] text-sm">{{ $t('fee') }}</p>
        </div>
      </UButton>

      <!-- Address Input -->
      <div class="space-y-6 mt-2 mb-2">
        <div class="space-y-2">
          <div
            class="relative w-full rounded-[0.8rem] border-2 duration-200 transition-all"
            :class="
              addressError
                ? 'border-red-500'
                : 'border-[#2c2c2c] focus-within:border-blue-600'
            "
          >
            <input
              v-model="withdrawalAddress"
              id="address"
              type="text"
              placeholder=" "
              class="peer w-full py-2.5 px-4 outline-none bg-transparent text-white"
              @input="validateAddressInput"
              @blur="validateAddressInput"
              :disabled="isProcessing"
            />
            <label
              for="address"
              class="absolute left-4 top-2.5 text-sm transition-all pointer-events-none
                peer-placeholder-shown:top-2.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#9b9b9b]
                peer-focus:top-[-0.55rem] peer-focus:left-3 peer-focus:px-1 peer-focus:bg-[#1d1d1d] 
                peer-focus:font-semibold peer-focus:text-xs peer-focus:text-blue-600
                peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:left-3
                peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:bg-[#1d1d1d]
                peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:font-semibold
                peer-[&:not(:placeholder-shown)]:text-[#9b9b9b]"
            >
              {{ $t('address') }}
            </label>
          </div>
          <p v-if="addressError" class="text-red-500 px-4 text-sm">
            {{ addressError }}
          </p>
        </div>

        <!-- Amount Input -->
        <div class="w-full space-y-2">
          <div
            class="relative w-full items-center justify-center rounded-[0.8rem] border-2 transition-all duration-200"
            :class="
              amountError
                ? 'border-red-500'
                : 'border-[#2c2c2c] focus-within:border-blue-600'
            "
          >
            <input
              v-model="withdrawAmount"
              type="number"
              step="any"
              placeholder=" "
              id="amount"
              class="peer w-full py-2.5 px-4 pr-16 outline-none bg-transparent text-white"
              @input="validateAmount"
              @blur="validateAmount"
              :disabled="isProcessing"
            />
            <label
              for="amount"
              class="absolute left-4 top-2.5 text-sm transition-all pointer-events-none
                peer-placeholder-shown:top-2.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#9b9b9b]
                peer-focus:top-[-0.55rem] peer-focus:left-3 peer-focus:px-1 peer-focus:bg-[#1d1d1d]
                peer-focus:font-semibold peer-focus:text-xs peer-focus:text-blue-600
                peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:left-3
                peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:bg-[#1d1d1d]
                peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:font-semibold
                peer-[&:not(:placeholder-shown)]:text-[#9b9b9b]"
            >
              {{ $t('amountLower') }} {{ tokenSymbol }}
            </label>

            <button
              type="button"
              @click="setMaxAmount"
              class="absolute right-4 top-1/2 -translate-y-1/2 px-2 py-1 text-sm font-bold text-blue-600 hover:text-blue-700 active:text-blue-800 transition-colors"
              :disabled="isProcessing"
            >
              {{ $t('max') }}
            </button>
          </div>
          <p v-if="amountError" class="text-red-500 text-sm px-4">
            {{ amountError }}
          </p>
          <p v-if="withdrawAmount && !amountError" class="text-[#9b9b9b] text-sm px-4">
            ≈ ${{ formatBalance(Number(withdrawAmount) * tokenPrice, 2) }}
          </p>
        </div>

        <!-- Comment Input (TON only) -->
        <div v-if="showCommentInput" class="space-y-2">
          <input
            v-model="comment"
            type="text"
            :placeholder="$t('commentOptional')"
            class="w-full p-2.5 outline-none rounded-[0.8rem] border-2 border-[#2c2c2c] text-white bg-transparent transition-all duration-200 focus:border-blue-600"
            :disabled="isProcessing"
          />
        </div>

        <!-- Add Comment Button (TON only) -->
        <button
          v-if="!showCommentInput && chainSymbol === 'TON'"
          @click="showCommentInput = true"
          class="w-full text-blue-600 hover:text-blue-700 active:text-blue-800 text-sm py-2 transition-colors"
        >
          + {{ $t('addComment') }}
        </button>
      </div>

      <!-- Info Block -->
      <div class="bg-[#2c2c2c]/30 rounded-lg p-4 space-y-2 text-sm">
        <div class="flex justify-between text-[#9b9b9b]">
          <span>{{ $t('minWithdrawal') }}</span>
          <span class="text-white">{{ minWithdrawal }} {{ tokenSymbol }}</span>
        </div>
        <div class="flex justify-between text-[#9b9b9b]">
          <span>{{ $t('networkFee') }}</span>
          <span class="text-white">{{ withdrawalFee }} {{ tokenSymbol }}</span>
        </div>
        <div v-if="withdrawAmount && !amountError" class="flex justify-between text-[#9b9b9b] pt-2 border-t border-[#2c2c2c]">
          <span>{{ $t('youWillReceive') }}</span>
          <span class="text-white font-semibold">
            {{ formatBalance(Number(withdrawAmount) - withdrawalFee) }} {{ tokenSymbol }}
          </span>
        </div>
      </div>

      <!-- Processing Error -->
      <p v-if="processingError" class="text-red-500 text-sm text-center">
        {{ processingError }}
      </p>
    </section>

    <!-- Continue Button -->
    <button
      @click="confirmWithdrawal"
      class="bottom-2 w-[calc(100%-2rem)] fixed rounded-lg justify-center items-center bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold py-3 px-4 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      :disabled="!isFormValid || isProcessing"
    >
      <span v-if="isProcessing">{{ $t('processing') }}...</span>
      <span v-else>{{ $t('continue') }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

// Components
import Spinner from '@/components/Spinner.vue'

// Stores
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { useAuthStore } from '@/stores/useAuthStore'

// API Composables
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceApi } from '@/composables/useBalanceApi'

// Utils
import { validateAddress } from '@/utils/validators'

// Types
import type { Token, Chain } from '@/stores/useTokenStore'

// ===== Setup =====
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

// Stores
const tokenStore = useTokenStore()
const balanceStore = useBalanceStore()
const authStore = useAuthStore()

// API
const tokenApi = useTokenApi()
const balanceApi = useBalanceApi()

// ===== Local State =====
const tokenSymbol = ref('')
const chainSymbol = ref('')
const withdrawAmount = ref('')
const withdrawalAddress = ref('')
const comment = ref('')
const showCommentInput = ref(false)

// Validation errors
const addressError = ref('')
const amountError = ref('')

// UI state
const isInitializing = ref(false)
const initError = ref<string | null>(null)
const isProcessing = ref(false)
const processingError = ref<string | null>(null)

// ===== Computed Properties =====

// Selected token
const selectedToken = computed<Token | undefined>(() => {
  return tokenStore.getTokenBySymbol(tokenSymbol.value)
})

// Selected chain
const selectedChain = computed<Chain | undefined>(() => {
  const chains = tokenStore.getCachedChains(tokenSymbol.value)
  return chains?.find(c => c.name === chainSymbol.value)
})

// Token data
const tokenPrice = computed(() => selectedToken.value?.price ?? 0)
const withdrawalFee = computed(() => selectedToken.value?.withdrawalFee ?? 0)
const minWithdrawal = computed(() => selectedToken.value?.minWithdrawal ?? 0)

// Token image (convert base64 to data URL)
const tokenImage = computed(() => {
  if (!selectedToken.value?.imageBase64) return ''
  const imageType = selectedToken.value.imageType || 'image/png'
  return `data:${imageType};base64,${selectedToken.value.imageBase64}`
})

// Chain image
const chainImage = computed(() => {
  if (!selectedChain.value?.imageBase64) return ''
  const imageType = selectedChain.value.imageType || 'image/png'
  return `data:${imageType};base64,${selectedChain.value.imageBase64}`
})

// Available balance
const availableBalance = computed(() => {
  return balanceStore.getAvailableBalance(tokenSymbol.value)
})

// Maximum withdrawable amount (balance - fee)
const maxWithdrawableAmount = computed(() => {
  const balance = availableBalance.value
  const fee = withdrawalFee.value
  return Math.max(0, balance - fee)
})

// Form validation
const isFormValid = computed(() => {
  return (
    !!withdrawAmount.value &&
    !!withdrawalAddress.value &&
    !amountError.value &&
    !addressError.value &&
    Number(withdrawAmount.value) > 0 &&
    !isProcessing.value
  )
})

// ===== Methods =====

/**
 * Format balance with proper decimals
 */
function formatBalance(value: number, decimals = 8): string {
  if (!value || isNaN(value)) return '0'
  const [intPart, decPart] = value.toFixed(decimals).split('.')
  const formattedInt = Number(intPart).toLocaleString('en-US')
  
  if (!decPart || Number(decPart) === 0) return formattedInt
  
  // Remove trailing zeros
  const trimmedDec = decPart.replace(/0+$/, '')
  return trimmedDec ? `${formattedInt}.${trimmedDec}` : formattedInt
}

/**
 * Set max amount
 */
function setMaxAmount() {
  if (maxWithdrawableAmount.value > 0) {
    withdrawAmount.value = maxWithdrawableAmount.value.toString()
    validateAmount()
  }
}

/**
 * Validate address input
 */
function validateAddressInput() {
  addressError.value = ''
  
  if (!withdrawalAddress.value.trim()) {
    addressError.value = t('addressIsRequired')
    return
  }

  if (!validateAddress(withdrawalAddress.value, chainSymbol.value)) {
    addressError.value = t('wrongAddressFormat')
    return
  }
}

/**
 * Validate amount input
 */
function validateAmount() {
  amountError.value = ''
  
  const amount = Number(withdrawAmount.value)
  
  if (!withdrawAmount.value || isNaN(amount)) {
    amountError.value = t('pleaseEnterValidNumber')
    return
  }

  if (amount <= 0) {
    amountError.value = t('amountMustBePositive')
    return
  }

  if (amount < minWithdrawal.value) {
    amountError.value = `${t('minAmount')} ${minWithdrawal.value} ${tokenSymbol.value}`
    return
  }

  if (amount > availableBalance.value) {
    amountError.value = `${t('insufficientBalance')}. ${t('available')}: ${formatBalance(availableBalance.value)} ${tokenSymbol.value}`
    return
  }

  const totalWithFee = amount + withdrawalFee.value
  if (totalWithFee > availableBalance.value) {
    amountError.value = `${t('maxAmount')} ${formatBalance(maxWithdrawableAmount.value)} ${tokenSymbol.value} (${t('includingFee')})`
    return
  }
}

/**
 * Initialize page data
 */
async function initializePage() {
  // Check authentication
  if (!authStore.isAuthenticated) {
    router.push('/login')
    return
  }

  // Get query params
  tokenSymbol.value = (route.query.token as string) || ''
  chainSymbol.value = (route.query.chain as string) || ''

  if (!tokenSymbol.value || !chainSymbol.value) {
    router.push('/withdraw')
    return
  }

  isInitializing.value = true
  initError.value = null

  try {
    // Fetch data in parallel
    await Promise.all([
      // Fetch tokens (if not cached)
      tokenApi.getAllTokens().catch(err => {
        console.error('Failed to fetch tokens:', err)
        throw new Error(t('failedToLoadTokens'))
      }),
      // Fetch chains for token
      tokenApi.getChainsForToken(tokenSymbol.value).catch(err => {
        console.error('Failed to fetch chains:', err)
        throw new Error(t('failedToLoadChains'))
      }),
      // Fetch balances
      balanceStore.fetchBalances().catch(err => {
        console.error('Failed to fetch balances:', err)
        throw new Error(t('failedToLoadBalances'))
      }),
    ])

    // Validate that token and chain exist
    if (!selectedToken.value) {
      throw new Error(`${t('tokenNotFound')}: ${tokenSymbol.value}`)
    }

    if (!selectedChain.value) {
      throw new Error(`${t('chainNotFound')}: ${chainSymbol.value}`)
    }

    // Check if chain is active
    if (selectedChain.value.isTestnet && !import.meta.dev) {
      throw new Error(t('testnetNotAvailable'))
    }

  } catch (err: any) {
    console.error('Initialization error:', err)
    initError.value = err?.message || t('failedToLoadData')
  } finally {
    isInitializing.value = false
  }
}

/**
 * Retry initialization
 */
async function retryInit() {
  await initializePage()
}

/**
 * Confirm withdrawal and navigate to confirmation page
 */
function confirmWithdrawal() {
  // Final validation
  validateAddressInput()
  validateAmount()

  if (!isFormValid.value) {
    return
  }

  // Navigate to confirmation page with all data
  router.push({
    path: '/withdraw/confirm',
    query: {
      token: tokenSymbol.value,
      chain: chainSymbol.value,
      amount: withdrawAmount.value,
      address: withdrawalAddress.value,
      ...(comment.value && { comment: comment.value }),
    },
  })
}

// ===== Telegram WebApp Integration =====
declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        ready: () => void
        expand: () => void
        BackButton: {
          show: () => void
          hide: () => void
          onClick: (callback: () => void) => void
          offClick: (callback: () => void) => void
        }
      }
    }
  }
}

let backButtonHandler: (() => void) | null = null

function setupTelegramWebApp() {
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    
    backButtonHandler = () => {
      router.push(`/withdraw/chain?token=${tokenSymbol.value}`)
    }
    
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(backButtonHandler)
  }
}

function cleanupTelegramWebApp() {
  if (window.Telegram?.WebApp && backButtonHandler) {
    window.Telegram.WebApp.BackButton.offClick(backButtonHandler)
    window.Telegram.WebApp.BackButton.hide()
    backButtonHandler = null
  }
}

// ===== Lifecycle =====
onMounted(async () => {
  setupTelegramWebApp()
  await initializePage()
})

onUnmounted(() => {
  cleanupTelegramWebApp()
})
</script>

<style scoped>
/* Remove number input spinners */
input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

input[type='number'] {
  -moz-appearance: textfield;
}

/* Disabled state */
input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

button:disabled {
  cursor: not-allowed;
}
</style>