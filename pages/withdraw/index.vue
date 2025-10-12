<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full px-4">
    <!-- Header & Search Bar -->
    <section class="flex flex-col items-center w-full mb-6">
      <h2 class="text-base font-semibold uppercase self-start text-gray-400 pb-4">
        {{ $t('withdrawCrypto') }}
      </h2>
      
      <div
        class="flex items-center border-2 w-full bg-transparent rounded-xl border-gray-800 transition-all duration-200 focus-within:border-blue-600"
      >
        <UIcon
          name="iconamoon:search-fill"
          class="mx-4 text-2xl text-gray-400"
        />
        <input
          v-model="searchQuery"
          type="text"
          :placeholder="searchFocused ? '' : $t('searchCoin')"
          @focus="searchFocused = true"
          @blur="searchFocused = false"
          class="w-full text-white py-3 bg-transparent outline-none placeholder-gray-500"
        />
      </div>
    </section>

    <!-- Loading State -->
    <div
      v-if="isLoadingData"
      class="flex flex-col items-center justify-center w-full py-20"
    >
      <Spinner class="mb-4" />
      <span class="text-gray-400">{{ $t('loading') }}</span>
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
      v-else-if="!filteredTokens.length"
      class="flex flex-col items-center justify-center w-full py-20"
    >
      <UIcon name="heroicons:magnifying-glass" class="w-16 h-16 text-gray-600 mb-4" />
      <p class="text-gray-400 text-center">
        {{ searchQuery ? $t('noTokensFound') : $t('noTokensAvailable') }}
      </p>
    </div>

    <!-- Token List -->
    <section v-else class="flex flex-col w-full space-y-1">
      <div
        v-for="tokenItem in filteredTokens"
        :key="tokenItem.symbol"
        class="flex items-center gap-3 rounded-lg cursor-pointer group"
        @click="selectToken(tokenItem)"
      >
        <!-- Token Icon -->
        <img
          :src="getTokenImage(tokenItem)"
          :alt="tokenItem.symbol"
          class="w-12 h-12 rounded-full object-cover flex-shrink-0"
          @error="handleImageError($event, tokenItem.symbol)"
        />

        <!-- Token Info & Balance -->
        <div
          class="flex flex-1 justify-between items-center border-b border-gray-800 group-hover:border-blue-600 group-active:border-blue-800 py-4 transition-colors duration-200"
        >
          <div class="flex-1">
            <p class="font-semibold text-white">{{ tokenItem.symbol }}</p>
            <p class="text-gray-400 text-sm">{{ tokenItem.name }}</p>
          </div>
          
          <div class="flex flex-col items-end">
            <p class="font-semibold text-white">
              {{ formatBalance(tokenItem.availableBalance) }} {{ tokenItem.symbol }}
            </p>
            <p class="text-gray-400 text-sm">
              ${{ formatUSD(tokenItem.availableBalance * tokenItem.price) }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Info Footer -->
    <div
      v-if="!isLoadingData && !hasError && filteredTokens.length > 0"
      class="w-full mt-6 mb-20 p-4 bg-blue-900/10 border border-blue-700/30 rounded-lg"
    >
      <p class="text-sm text-blue-300">
        ℹ️ {{ $t('withdrawalInfo') }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'

// ===========================
// SETUP & INITIALIZATION
// ===========================

const router = useRouter()

// API & Store
const { getAllTokens, tokens, isLoadingTokens, tokensError } = useTokenApi()
const balanceStore = useBalanceStore()
const { balances, isLoadingBalances, balancesError } = storeToRefs(balanceStore)

// ===========================
// LOCAL STATE
// ===========================

const searchQuery = ref('')
const searchFocused = ref(false)
const initialLoadComplete = ref(false)

// ===========================
// COMPUTED PROPERTIES
// ===========================

const isLoadingData = computed(() => 
  (isLoadingTokens.value || isLoadingBalances.value) && !initialLoadComplete.value
)

const hasError = computed(() => 
  !!(tokensError.value || balancesError.value)
)

const displayError = computed(() => 
  tokensError.value || balancesError.value || 'Unknown error occurred'
)

/**
 * Combine tokens with their balances
 */
const tokensWithBalances = computed(() => {
  if (!tokens.value?.length) return []

  // Create unique token map to avoid duplicates
  const tokenMap = new Map()

  tokens.value.forEach(token => {
    if (!tokenMap.has(token.symbol)) {
      const availableBalance = balanceStore.getAvailableBalance(token.symbol)
      const lockedBalance = balanceStore.getLockedBalance(token.symbol)
      
      tokenMap.set(token.symbol, {
        ...token,
        availableBalance,
        lockedBalance,
        totalBalance: availableBalance + lockedBalance,
        imageDataUrl: getTokenImage(token)
      })
    }
  })

  return Array.from(tokenMap.values())
})

/**
 * Filter and sort tokens based on search query
 */
const filteredTokens = computed(() => {
  let filtered = tokensWithBalances.value

  // Apply search filter
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase().trim()
    
    filtered = filtered.filter(token => {
      const symbol = token.symbol.toLowerCase()
      const name = token.name.toLowerCase()

      // Exact match gets highest priority
      if (symbol === query) return true
      
      // Symbol starts with query
      if (symbol.startsWith(query)) return true
      
      // Name contains query
      if (name.includes(query)) return true
      
      return false
    })
  }

  // Sort by USD value (highest first)
  filtered.sort((a, b) => {
    const aValue = a.availableBalance * a.price
    const bValue = b.availableBalance * b.price
    return bValue - aValue
  })

  return filtered
})

// ===========================
// METHODS
// ===========================

/**
 * Get token image URL with fallback
 */
const getTokenImage = (token: any): string => {
  if (token.imageBase64 && token.imageType) {
    return `data:${token.imageType};base64,${token.imageBase64}`
  }
  return token.imageDataUrl || token.icon || `https://via.placeholder.com/40/333/fff?text=${token.symbol}`
}

/**
 * Handle image loading errors
 */
const handleImageError = (event: Event, symbol: string) => {
  const target = event.target as HTMLImageElement
  target.src = `https://via.placeholder.com/40/333/fff?text=${symbol}`
}

/**
 * Format balance with appropriate decimals
 */
const formatBalance = (value: number, maxDecimals = 8): string => {
  if (!value || isNaN(value)) return '0'
  
  // For very small numbers, use scientific notation
  if (value > 0 && value < 0.00000001) {
    return value.toExponential(2)
  }
  
  const [integer, decimal] = value.toString().split('.')
  const formattedInteger = Number(integer).toLocaleString('en-US')
  
  if (!decimal || Number(decimal) === 0) return formattedInteger
  
  const trimmedDecimal = decimal.slice(0, maxDecimals).replace(/0+$/, '')
  return trimmedDecimal ? `${formattedInteger}.${trimmedDecimal}` : formattedInteger
}

/**
 * Format USD value with 2 decimal places
 */
const formatUSD = (value: number): string => {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
}

/**
 * Navigate to chain selection with selected token
 */
const selectToken = (token: any) => {
  if (token.availableBalance <= 0) {
    // Could show a toast notification here
    console.warn('Cannot withdraw token with zero balance')
    return
  }

  router.push({
    path: '/withdraw/chain',
    query: { token: token.symbol }
  })
}

/**
 * Load all required data
 */
const loadData = async () => {
  try {
    // Fetch tokens and balances in parallel
    await Promise.all([
      getAllTokens({ force: false }),
      balanceStore.fetchBalances({ force: false })
    ])
  } catch (error) {
    console.error('[WithdrawTokenSelect] Load data error:', error)
    // Errors are already set in stores
  } finally {
    initialLoadComplete.value = true
  }
}

/**
 * Retry loading data
 */
const retryLoad = async () => {
  initialLoadComplete.value = false
  await loadData()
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
    WebApp.BackButton.onClick(() => {
      router.push('/')
    })
  }
})

// Auto-refresh balances every 30 seconds if user is on the page
let refreshInterval: NodeJS.Timeout | null = null

onMounted(() => {
  refreshInterval = setInterval(() => {
    if (document.visibilityState === 'visible') {
      balanceStore.fetchBalances({ force: true })
    }
  }, 30000)
})

onUnmounted(() => {
  if (refreshInterval) {
    clearInterval(refreshInterval)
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
/* Smooth transitions for list items */
.group {
  transition: transform 0.15s ease-out;
}

.group:active {
  transform: scale(0.98);
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-thumb {
  background: #444;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #555;
}
</style>