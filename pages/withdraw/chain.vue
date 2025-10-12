<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full px-4">
    <!-- Header -->
    <section class="flex flex-col items-center w-full mb-6">
      <div class="flex items-center justify-between w-full mb-4">
        <h2 class="text-base font-semibold uppercase text-gray-400">
          {{ $t('selectNetwork') }}
        </h2>
        <div v-if="selectedToken" class="flex items-center space-x-2">
          <img
            :src="tokenImage"
            :alt="selectedToken.symbol"
            class="w-6 h-6 rounded-full"
            @error="handleImageError"
          />
          <span class="font-semibold text-white">{{ selectedToken.symbol }}</span>
        </div>
      </div>
    </section>

    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full py-20"
    >
      <Spinner class="mb-4" />
      <span class="text-gray-400">{{ $t('loadingNetworks') }}</span>
    </div>

    <!-- Error State -->
    <div
      v-else-if="hasError"
      class="flex flex-col items-center justify-center w-full py-10"
    >
      <div class="bg-red-900/20 border border-red-700/50 rounded-lg p-6 w-full max-w-md">
        <div class="flex items-start space-x-3">
          <UIcon name="heroicons:exclamation-circle" class="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
          <div class="flex-1">
            <h3 class="font-semibold text-red-400 mb-2">{{ $t('error') }}</h3>
            <p class="text-sm text-red-300">{{ displayError }}</p>
          </div>
        </div>
        <button
          @click="retryLoad"
          class="mt-4 w-full px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors text-white font-medium"
        >
          {{ $t('retry') }}
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="!availableChains.length"
      class="flex flex-col items-center justify-center w-full py-20"
    >
      <UIcon name="heroicons:link-slash" class="w-16 h-16 text-gray-600 mb-4" />
      <p class="text-gray-400 text-center">
        {{ $t('noNetworksAvailable') }}
      </p>
    </div>

    <!-- Chain List -->
    <section v-else class="flex flex-col w-full space-y-3">
      <div
        v-for="chain in availableChains"
        :key="chain.name"
        class="border border-gray-800 rounded-xl p-4 cursor-pointer hover:border-blue-600 hover:bg-blue-900/5 active:border-blue-800 transition-all duration-200 group"
        @click="selectChain(chain)"
      >
        <div class="flex items-center space-x-4">
          <!-- Chain Icon -->
          <img
            :src="getChainImage(chain)"
            :alt="chain.name"
            class="w-12 h-12 rounded-full object-cover flex-shrink-0"
            @error="(e) => handleChainImageError(e, chain.name)"
          />

          <!-- Chain Info -->
          <div class="flex-1">
            <div class="flex items-center space-x-2 mb-1">
              <p class="font-semibold text-white">{{ chain.fullName }}</p>
              <span class="px-2 py-0.5 bg-gray-800 rounded text-xs text-gray-400">
                {{ chain.name }}
              </span>
            </div>
            
            <!-- Withdrawal Fee -->
            <div class="flex items-center space-x-4 text-sm text-gray-400">
              <div class="flex items-center space-x-1">
                <UIcon name="heroicons:banknotes" class="w-4 h-4" />
                <span>{{ $t('fee') }}: {{ formatFee(chain.withdrawalFee) }} {{ selectedToken?.symbol }}</span>
              </div>
              
              <!-- Confirmations (if available) -->
              <div v-if="chain.confirmations" class="flex items-center space-x-1">
                <UIcon name="heroicons:check-badge" class="w-4 h-4" />
                <span>{{ chain.confirmations }} {{ $t('confirmations') }}</span>
              </div>
            </div>

            <!-- Network Status -->
            <div class="mt-2 flex items-center space-x-2">
              <span
                :class="[
                  'w-2 h-2 rounded-full',
                  chain.isActive !== false ? 'bg-green-500' : 'bg-red-500'
                ]"
              />
              <span class="text-xs" :class="chain.isActive !== false ? 'text-green-400' : 'text-red-400'">
                {{ chain.isActive !== false ? $t('active') : $t('maintenance') }}
              </span>
            </div>
          </div>

          <!-- Arrow Icon -->
          <UIcon
            name="heroicons:chevron-right"
            class="w-5 h-5 text-gray-600 group-hover:text-blue-500 transition-colors"
          />
        </div>
      </div>
    </section>

    <!-- Info Footer -->
    <div
      v-if="!isLoading && !hasError && availableChains.length > 0"
      class="w-full mt-6 mb-20 p-4 bg-yellow-900/10 border border-yellow-700/30 rounded-lg"
    >
      <div class="flex items-start space-x-3">
        <UIcon name="heroicons:exclamation-triangle" class="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
        <div class="flex-1">
          <p class="text-sm text-yellow-200 font-medium mb-1">{{ $t('important') }}</p>
          <p class="text-sm text-yellow-300">
            {{ $t('networkSelectionWarning') }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import { useWithdrawalApi } from '@/composables/useWithdrawalApi'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import type { Token, Chain } from '@/stores/useTokenStore'

// ===========================
// SETUP & INITIALIZATION
// ===========================

const route = useRoute()
const router = useRouter()

// API & Store
const { getTokenBySymbol } = useTokenApi()
const { getChainsForToken, store: withdrawalStore } = useWithdrawalApi()
const { isLoadingChains, chainsError } = storeToRefs(withdrawalStore)

// ===========================
// LOCAL STATE
// ===========================

const tokenSymbol = ref('')
const selectedToken = ref<Token | null>(null)
const availableChains = ref<Chain[]>([])
const initialLoadComplete = ref(false)

// ===========================
// COMPUTED PROPERTIES
// ===========================

const isLoading = computed(() => 
  isLoadingChains.value && !initialLoadComplete.value
)

const hasError = computed(() => !!chainsError.value)

const displayError = computed(() => 
  chainsError.value || 'Failed to load networks'
)

const tokenImage = computed(() => {
  if (!selectedToken.value) return ''
  const token = selectedToken.value
  
  if (token.imageBase64 && token.imageType) {
    return `data:${token.imageType};base64,${token.imageBase64}`
  }
  
  return token.imageDataUrl || token.icon || `https://via.placeholder.com/40/333/fff?text=${token.symbol}`
})

// ===========================
// METHODS
// ===========================

/**
 * Get chain image URL with fallback
 */
const getChainImage = (chain: Chain): string => {
  if (chain.imageBase64 && chain.imageType) {
    return `data:${chain.imageType};base64,${chain.imageBase64}`
  }
  return chain.imageDataUrl || `https://via.placeholder.com/40/333/fff?text=${chain.symbol || chain.name}`
}

/**
 * Handle token image loading errors
 */
const handleImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  target.src = `https://via.placeholder.com/40/333/fff?text=${tokenSymbol.value}`
}

/**
 * Handle chain image loading errors
 */
const handleChainImageError = (event: Event, chainName: string) => {
  const target = event.target as HTMLImageElement
  target.src = `https://via.placeholder.com/40/333/fff?text=${chainName}`
}

/**
 * Format withdrawal fee
 */
const formatFee = (fee: number | undefined): string => {
  if (!fee && fee !== 0) return '—'
  
  if (fee === 0) return '0'
  
  // For very small numbers
  if (fee > 0 && fee < 0.000001) {
    return fee.toExponential(2)
  }
  
  // Remove trailing zeros
  return fee.toString().replace(/\.?0+$/, '')
}

/**
 * Load token and chains data
 */
const loadData = async () => {
  try {
    // Get token symbol from query
    tokenSymbol.value = route.query.token as string

    if (!tokenSymbol.value) {
      throw new Error('Token symbol is required')
    }

    // Find token data
    const token = getTokenBySymbol(tokenSymbol.value)
    if (!token) {
      throw new Error(`Token ${tokenSymbol.value} not found`)
    }
    selectedToken.value = token

    // Fetch chains for token
    const chains = await getChainsForToken(tokenSymbol.value)
    
    if (!chains || chains.length === 0) {
      throw new Error(`No networks available for ${tokenSymbol.value}`)
    }

    // Filter active chains and sort by fee
    availableChains.value = chains
      .filter(chain => chain.isActive !== false)
      .sort((a, b) => {
        const feeA = a.withdrawalFee || 0
        const feeB = b.withdrawalFee || 0
        return feeA - feeB
      })

  } catch (error: any) {
    console.error('[WithdrawChainSelect] Load data error:', error)
    withdrawalStore.setChainsError(error.message || 'Failed to load networks')
    throw error
  } finally {
    initialLoadComplete.value = true
  }
}

/**
 * Retry loading data
 */
const retryLoad = async () => {
  initialLoadComplete.value = false
  withdrawalStore.clearErrors()
  await loadData()
}

/**
 * Navigate to amount input with selected chain
 */
const selectChain = (chain: Chain) => {
  if (chain.isActive === false) {
    console.warn('Cannot select inactive chain')
    // Could show a toast notification here
    return
  }

  router.push({
    path: '/withdraw/amount',
    query: {
      token: tokenSymbol.value,
      chain: chain.name
    }
  })
}

/**
 * Navigate back to token selection
 */
const goBack = () => {
  router.push('/withdraw')
}

// ===========================
// LIFECYCLE HOOKS
// ===========================

onMounted(async () => {
  await loadData()

  // Telegram WebApp integration
  if (process.client && window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(goBack)
  }
})

// Watch for token changes in query
watch(
  () => route.query.token,
  async (newToken, oldToken) => {
    if (newToken && newToken !== oldToken) {
      initialLoadComplete.value = false
      await loadData()
    }
  }
)

// Declare global types
declare global {
  interface Window {
    Telegram?: any
  }
}
</script>

<style scoped>
/* Smooth hover effects */
.group {
  transition: all 0.2s ease-out;
}

.group:active {
  transform: scale(0.98);
}
</style>