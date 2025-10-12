<template>
  <div class="flex flex-col items-center justify-center min-h-screen w-full px-4 pb-24">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center w-full space-y-4">
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="displayError" class="flex flex-col items-center justify-center w-full max-w-md">
      <div class="bg-red-900/20 border border-red-700/50 rounded-lg p-6 w-full">
        <div class="flex items-start space-x-3">
          <UIcon name="heroicons:exclamation-circle" class="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
          <div class="flex-1">
            <h3 class="font-semibold text-red-400 mb-2">{{ $t('error') }}</h3>
            <p class="text-sm text-red-300">{{ displayError }}</p>
          </div>
        </div>
      </div>
      <button
        @click="goBack"
        class="mt-6 px-6 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
      >
        {{ $t('goBack') }}
      </button>
    </div>

    <!-- Main Content -->
    <section v-else class="w-full max-w-md space-y-6">
      <!-- Header -->
      <h1 class="text-2xl font-bold mb-6">{{ $t('confirmWithdrawal') }}</h1>

      <!-- Total Amount Section -->
      <div class="relative">
        <div class="flex items-center space-x-4">
          <img
            :src="tokenImage"
            :alt="token"
            class="w-12 h-12 rounded-full object-cover"
            @error="handleImageError($event, 'token')"
          />
          <div class="flex-1">
            <p class="text-sm text-gray-400">{{ $t('totalAmount') }}</p>
            <p class="text-xl font-semibold">
              {{ formatBalance(totalAmount) }} {{ token }}
            </p>
            <p class="text-sm text-gray-500">
              ${{ formatBalance(totalAmount * tokenPrice) }}
            </p>
          </div>
        </div>
        
        <!-- Connector Line -->
        <div class="absolute left-6 top-16 w-0.5 h-16 bg-gray-800 rounded" />
      </div>

      <!-- Fee Section -->
      <div class="relative pl-16">
        <div>
          <p class="text-sm text-gray-400">{{ $t('networkFee') }}</p>
          <p class="font-semibold">
            {{ formatBalance(withdrawalFee) }} {{ token }}
          </p>
          <p class="text-sm text-gray-500">
            ${{ formatBalance(withdrawalFee * tokenPrice) }}
          </p>
        </div>
        
        <!-- Connector Line -->
        <div class="absolute left-[-2.5rem] top-12 w-0.5 h-16 bg-gray-800 rounded" />
      </div>

      <!-- Sending Amount Section -->
      <div class="pl-16">
        <p class="text-sm text-gray-400">{{ $t('youWillReceive') }}</p>
        <p class="text-xl font-semibold">
          {{ formatBalance(amount) }} {{ token }}
        </p>
        <p class="text-sm text-gray-500">
          ${{ formatBalance(amount * tokenPrice) }}
        </p>
      </div>

      <!-- Divider -->
      <div class="border-t border-gray-800 my-6" />

      <!-- Network Section -->
      <div class="flex items-center space-x-4">
        <img
          :src="chainImage"
          :alt="chain"
          class="w-10 h-10 rounded-full object-cover"
          @error="handleImageError($event, 'chain')"
        />
        <div>
          <p class="text-sm text-gray-400">{{ $t('network') }}</p>
          <p class="font-semibold">{{ chainFullName }} ({{ chain }})</p>
        </div>
      </div>

      <!-- Address Section -->
      <div class="flex items-start space-x-4">
        <div class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full flex-shrink-0">
          <UIcon name="ci:arrow-up-right-md" class="text-white text-xl" />
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-sm text-gray-400 mb-1">{{ $t('toAddress') }}</p>
          <div class="flex items-center space-x-2">
            <p class="text-sm font-mono text-blue-400 break-all flex-1">
              {{ address }}
            </p>
            <Transition name="fade-scale" mode="out-in">
              <button
                :key="copied ? 'check' : 'copy'"
                @click="copyToClipboard"
                class="flex-shrink-0 p-2 hover:bg-gray-800 rounded transition-colors"
                :title="copied ? $t('copied') : $t('copy')"
              >
                <UIcon
                  :name="copied ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
                  class="w-5 h-5"
                  :class="copied ? 'text-green-500' : 'text-gray-400'"
                />
              </button>
            </Transition>
          </div>
        </div>
      </div>

      <!-- Warning -->
      <div class="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-4">
        <div class="flex items-start space-x-3">
          <UIcon name="heroicons:exclamation-triangle" class="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <p class="text-sm text-yellow-200">
            {{ $t('withdrawalWarning') }}
          </p>
        </div>
      </div>
    </section>

    <!-- Fixed Confirm Button -->
    <button
      v-if="!isLoading && !displayError"
      @click="handleSubmit"
      :disabled="isSubmitting"
      class="fixed bottom-6 left-4 right-4 max-w-md mx-auto bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
    >
      <Spinner v-if="isSubmitting" class="w-5 h-5" />
      <span>{{ isSubmitting ? $t('processing') : $t('confirmWithdrawal') }}</span>
    </button>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWithdrawalApi } from '@/composables/useWithdrawalApi'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'

// ===========================
// SETUP & INITIALIZATION
// ===========================

const route = useRoute()
const router = useRouter()

// API composable with reactive store access
const {
  fetchAllTokens,
  getChainsForToken,
  createWithdrawal,
  store: withdrawalStore
} = useWithdrawalApi()

// Reactive store values
const {
  tokens,
  isLoadingTokens,
  isLoadingChains,
  isProcessingWithdrawal,
  tokensError,
  chainsError,
  withdrawalError
} = storeToRefs(withdrawalStore)

// ===========================
// LOCAL STATE
// ===========================

const token = ref('')
const chain = ref('')
const amount = ref(0)
const address = ref('')
const copied = ref(false)

// Component-specific loading states
const initialLoading = ref(true)
const isSubmitting = ref(false)

// Data from API
const tokenData = ref<any>(null)
const chainData = ref<any>(null)

// ===========================
// COMPUTED PROPERTIES
// ===========================

const isLoading = computed(() => 
  initialLoading.value || isLoadingTokens.value || isLoadingChains.value
)

const displayError = computed(() => 
  tokensError.value || chainsError.value || withdrawalError.value
)

const tokenPrice = computed(() => tokenData.value?.price || 0)
const withdrawalFee = computed(() => tokenData.value?.withdrawalFee || 0)
const totalAmount = computed(() => amount.value + withdrawalFee.value)
const chainFullName = computed(() => chainData.value?.fullName || chain.value)

const tokenImage = computed(() => {
  if (!tokenData.value) return ''
  const { imageBase64, imageType, imageDataUrl, icon } = tokenData.value
  if (imageBase64 && imageType) {
    return `data:${imageType};base64,${imageBase64}`
  }
  return imageDataUrl || icon || ''
})

const chainImage = computed(() => {
  if (!chainData.value) return ''
  const { imageBase64, imageType, imageDataUrl } = chainData.value
  if (imageBase64 && imageType) {
    return `data:${imageType};base64,${imageBase64}`
  }
  return imageDataUrl || ''
})

// ===========================
// METHODS
// ===========================

/**
 * Format number with localization and decimal precision
 */
const formatBalance = (value: number, maxDecimals = 8): string => {
  if (!value || isNaN(value)) return '0'
  
  const [integer, decimal] = value.toString().split('.')
  const formattedInteger = Number(integer).toLocaleString('en-US')
  
  if (!decimal || Number(decimal) === 0) return formattedInteger
  
  const trimmedDecimal = decimal.slice(0, maxDecimals).replace(/0+$/, '')
  return trimmedDecimal ? `${formattedInteger}.${trimmedDecimal}` : formattedInteger
}

/**
 * Copy address to clipboard
 */
const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(address.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch (err) {
    console.error('[Withdrawal] Failed to copy address:', err)
  }
}

/**
 * Handle image loading errors
 */
const handleImageError = (event: Event, type: 'token' | 'chain') => {
  const target = event.target as HTMLImageElement
  target.src = `https://via.placeholder.com/40/333/fff?text=${type === 'token' ? token.value : chain.value}`
}

/**
 * Navigate back to previous page
 */
const goBack = () => {
  const tokenQuery = route.query.token || ''
  router.push(`/withdraw/chain?token=${tokenQuery}`)
}

/**
 * Load withdrawal data from query params and API
 */
const loadWithdrawalData = async () => {
  try {
    // Parse query parameters
    token.value = route.query.token as string
    chain.value = route.query.chain as string
    amount.value = Number(route.query.amount)
    address.value = route.query.address as string

    // Validate required params
    if (!token.value || !chain.value || !amount.value || !address.value) {
      throw new Error('Missing required withdrawal parameters')
    }

    // Fetch tokens if not loaded
    if (!tokens.value.length) {
      await fetchAllTokens()
    }

    // Find token data from store
    const foundToken = tokens.value.find(t => t.symbol === token.value)
    if (!foundToken) {
      throw new Error(`Token ${token.value} not found`)
    }
    tokenData.value = foundToken

    // Fetch chains for token
    const chains = await getChainsForToken(token.value)
    const foundChain = chains.find(c => c.name === chain.value)
    
    if (!foundChain) {
      throw new Error(`Chain ${chain.value} not available for ${token.value}`)
    }
    chainData.value = foundChain

    // Validate amount against balance
    if (amount.value > foundToken.available) {
      throw new Error(`Insufficient balance. Available: ${foundToken.available} ${token.value}`)
    }

    // Validate minimum withdrawal
    if (amount.value < foundToken.minWithdrawal) {
      throw new Error(`Amount below minimum withdrawal of ${foundToken.minWithdrawal} ${token.value}`)
    }

  } catch (error: any) {
    console.error('[Withdrawal] Load data error:', error)
    withdrawalStore.setTokensError(error.message || 'Failed to load withdrawal data')
    throw error
  }
}

/**
 * Submit withdrawal request
 */
const handleSubmit = async () => {
  isSubmitting.value = true
  withdrawalStore.clearErrors()

  try {
    const result = await createWithdrawal(
      token.value,
      chain.value,
      amount.value.toString(),
      address.value
    )

    if (result.status === 'success') {
      // Navigate to success page with withdrawal data
      router.push({
        path: '/withdraw/success',
        query: {
          withdrawalData: JSON.stringify({
            id: result.id,
            txHash: result.txHash,
            token: token.value,
            chain: chain.value,
            amount: amount.value,
            address: address.value,
            fee: withdrawalFee.value
          })
        }
      })
    } else {
      throw new Error(result.message || 'Withdrawal failed')
    }
  } catch (error: any) {
    console.error('[Withdrawal] Submit error:', error)
    // Error is already set in store by createWithdrawal
  } finally {
    isSubmitting.value = false
  }
}

// ===========================
// LIFECYCLE HOOKS
// ===========================

onMounted(async () => {
  initialLoading.value = true

  try {
    await loadWithdrawalData()
  } catch (error) {
    // Error handling done in loadWithdrawalData
  } finally {
    initialLoading.value = false
  }

  // Telegram WebApp integration
  if (process.client && window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(goBack)
  }
})

// Watch for query param changes (if user navigates back/forward)
watch(
  () => route.query,
  async (newQuery, oldQuery) => {
    if (JSON.stringify(newQuery) !== JSON.stringify(oldQuery)) {
      initialLoading.value = true
      try {
        await loadWithdrawalData()
      } catch (error) {
        // Error already handled
      } finally {
        initialLoading.value = false
      }
    }
  }
);
</script>