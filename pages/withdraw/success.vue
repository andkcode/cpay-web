<template>
  <section
    class="flex flex-col items-center justify-between w-full h-screen overflow-hidden fixed inset-0"
  >
    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full h-full"
    >
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="errorMessage" class="flex flex-col items-center justify-center w-full h-full">
      <div class="text-red-500 text-center py-4 px-6">
        <UIcon name="heroicons:exclamation-circle" class="w-16 h-16 mx-auto mb-4" />
        <p class="text-lg">{{ errorMessage }}</p>
        <button
          @click="goToHome"
          class="mt-6 px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors"
        >
          {{ $t('goHome') }}
        </button>
      </div>
    </div>

    <!-- Success Content -->
    <div
      v-else
      class="flex-1 flex flex-col items-center justify-center space-y-6 px-4"
    >
      <!-- Success Icon -->
      <div
        class="w-17 h-17 border-green-600 border-4 rounded-full flex items-center justify-center animate-success"
        @animationend="playSuccessSound"
      >
        <UIcon name="ph:check-bold" class="text-green-600 text-4xl" />
      </div>

      <!-- Withdrawal Info -->
      <div class="flex flex-col items-center justify-center mt-2">
        <div class="flex items-center space-x-2 mb-1">
          <img
            :src="tokenImage"
            :alt="withdrawalData?.token"
            class="w-8 h-8 rounded-full"
            @error="handleImageError"
          />
          <span class="text-white text-3xl font-semibold">
            {{ formatAmount(withdrawalAmount) }}
            {{ withdrawalData?.token }}
          </span>
        </div>

        <div class="flex items-center justify-center mb-4">
          <span class="text-[#9b9b9b] text-sm">
            ${{ formatAmount(withdrawalAmount * tokenPrice) }}
          </span>
        </div>

        <p class="text-center text-sm text-white max-w-[18rem]">
          {{ $t('coinsVia') }} {{ withdrawalData?.chain }} {{ $t('willBeSendTo') }}
          <span class="text-blue-500 break-all">
            {{ formatAddress(withdrawalData?.address) }}
          </span>
          {{ $t('shortly') }}
        </p>

        <!-- Transaction Hash (if available) -->
        <div v-if="withdrawalData?.txHash" class="mt-6 w-full max-w-sm">
          <div class="bg-gray-900/50 border border-gray-800 rounded-lg p-4">
            <p class="text-xs text-gray-400 mb-2">{{ $t('transactionHash') }}</p>
            <div class="flex items-center justify-between space-x-2">
              <span class="text-sm text-blue-400 font-mono break-all">
                {{ formatTxHash(withdrawalData.txHash) }}
              </span>
              <button
                @click="copyTxHash"
                class="flex-shrink-0 p-2 hover:bg-gray-800 rounded transition-colors"
              >
                <UIcon
                  :name="copied ? 'heroicons:check' : 'heroicons:clipboard'"
                  class="w-4 h-4"
                  :class="copied ? 'text-green-500' : 'text-gray-400'"
                />
              </button>
            </div>
          </div>
        </div>

        <!-- Withdrawal ID -->
        <div v-if="withdrawalData?.id" class="mt-4">
          <p class="text-xs text-gray-500">
            {{ $t('withdrawalId') }}: <span class="font-mono">{{ withdrawalData.id }}</span>
          </p>
        </div>
      </div>
    </div>

    <!-- Done Button -->
    <button
      v-if="!isLoading && !errorMessage"
      @click="goToHome"
      class="w-[calc(100%-2rem)] cursor-pointer mb-2 rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
    >
      {{ $t('openWallet') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import type { Token } from '@/stores/useTokenStore'

// ===========================
// TYPES
// ===========================

interface WithdrawalData {
  id?: string
  token: string
  chain: string
  amount: number | string
  address: string
  txHash?: string
  fee?: number
  createdAt?: string
}

// ===========================
// SETUP & INITIALIZATION
// ===========================

const route = useRoute()
const router = useRouter()

// API & Store
const { getTokenBySymbol } = useTokenApi()
const balanceStore = useBalanceStore()
const { isLoadingBalances } = storeToRefs(balanceStore)

// ===========================
// LOCAL STATE
// ===========================

const withdrawalData = ref<WithdrawalData | null>(null)
const selectedToken = ref<Token | null>(null)
const errorMessage = ref('')
const initialLoadComplete = ref(false)
const copied = ref(false)

// Audio
const successSound = ref<HTMLAudioElement | null>(null)

// ===========================
// COMPUTED PROPERTIES
// ===========================

const isLoading = computed(() => 
  !initialLoadComplete.value
)

const withdrawalAmount = computed(() => {
  const amount = withdrawalData.value?.amount
  return typeof amount === 'string' ? parseFloat(amount) : (amount || 0)
})

const tokenPrice = computed(() => 
  selectedToken.value?.price || 0
)

const tokenImage = computed(() => {
  if (!selectedToken.value) return ''
  const token = selectedToken.value
  
  if (token.imageBase64 && token.imageType) {
    return `data:${token.imageType};base64,${token.imageBase64}`
  }
  
  return token.imageDataUrl || token.icon || '/default-token.png'
})

// ===========================
// METHODS
// ===========================

/**
 * Format amount with 2 decimal places
 */
const formatAmount = (value: number): string => {
  if (!value || isNaN(value)) return '0.00'
  return value.toFixed(2).replace(/\.?0+$/, '')
}

/**
 * Format transaction hash (show first 6 and last 4 characters)
 */
const formatTxHash = (hash?: string): string => {
  if (!hash) return ''
  if (hash.length <= 10) return hash
  return `${hash.slice(0, 6)}...${hash.slice(-4)}`
}

/**
 * Format address (show first 6 and last 4 characters)
 */
const formatAddress = (address?: string): string => {
  if (!address) return ''
  if (address.length <= 10) return address
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

/**
 * Handle image loading errors
 */
const handleImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  target.src = '/default-token.png'
}

/**
 * Copy transaction hash to clipboard
 */
const copyTxHash = async () => {
  if (!withdrawalData.value?.txHash) return
  
  try {
    await navigator.clipboard.writeText(withdrawalData.value.txHash)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch (err) {
    console.error('Failed to copy:', err)
  }
}

/**
 * Navigate to home/wallet page
 */
const goToHome = () => {
  router.push('/')
}

/**
 * Play success sound
 */
const playSuccessSound = () => {
  if (!successSound.value) return
  
  successSound.value.currentTime = 0
  successSound.value.play().catch((err) => {
    console.warn('Autoplay blocked:', err)
    // Fallback: play on next user interaction
    document.addEventListener('click', () => {
      if (successSound.value) {
        successSound.value.play()
      }
    }, { once: true })
  })
}

/**
 * Load withdrawal data and token info
 */
const loadData = async () => {
  try {
    // Parse withdrawal data from query
    const queryData = route.query.withdrawalData
    if (!queryData) {
      throw new Error('Withdrawal data not found')
    }

    // Parse JSON data
    withdrawalData.value = JSON.parse(queryData as string) as WithdrawalData

    if (!withdrawalData.value?.token) {
      throw new Error('Invalid withdrawal data: missing token')
    }

    // Find token from store
    const tokenData = getTokenBySymbol(withdrawalData.value.token)
    if (!tokenData) {
      throw new Error(`Token ${withdrawalData.value.token} not found`)
    }
    selectedToken.value = tokenData

    // Refresh balance in background (don't await - let it update in background)
    balanceStore.refreshBalances().catch(err => {
      console.warn('Failed to refresh balances:', err)
    })

  } catch (error: any) {
    console.error('[WithdrawalSuccess] Load error:', error)
    errorMessage.value = error.message || 'Failed to load withdrawal data'
  } finally {
    initialLoadComplete.value = true
  }
}

// ===========================
// LIFECYCLE HOOKS
// ===========================

onMounted(async () => {
  // Initialize success sound
  if (process.client) {
    successSound.value = new Audio('/sounds/payment.mp3')
  }

  await loadData()

  // Telegram WebApp integration
  if (process.client && window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.hide() // Hide back button on success page
  }
})

// Cleanup
onUnmounted(() => {
  if (successSound.value) {
    successSound.value.pause()
    successSound.value = null
  }
})

// Declare global types
declare global {
  interface Window {
    Telegram?: any
  }
}
</script>

<style scoped>
@keyframes success {
  0% {
    transform: scale(0);
    opacity: 0;
  }
  50% {
    transform: scale(1.2);
    opacity: 1;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.animate-success {
  animation: success 0.6s ease-out forwards;
}
</style>