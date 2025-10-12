<template>
  <div class="flex flex-col items-center justify-start w-full text-white px-4">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center w-full py-20">
      <Spinner class="mb-4" />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <!-- Main Content -->
    <div v-else class="flex flex-col items-center w-full">
      <!-- Icon -->
      <div
        class="my-4 relative flex items-center justify-center w-22 h-22 rounded-full bg-blue-600"
      >
        <img
          v-if="tokenImage"
          :src="tokenImage"
          :alt="token"
          class="w-12 h-12 rounded-full"
          @error="handleImageError"
        />
        <span
          class="py-1 px-1 bottom-0 right-0 border-2 border-[#232323] bg-red-500 flex justify-center items-center absolute rounded-full"
        >
          <UIcon name="pepicons-pop:line-x" class="px-0 py-0" />
        </span>
      </div>

      <!-- Message -->
      <h1 class="text-2xl font-bold text-center w-full">
        {{ $t('notEnough') }} {{ token }} {{ $t('toWithdraw') }}
      </h1>

      <div class="w-full text-gray-400 bg-[#232323] px-4 py-1 rounded-lg my-4">
        <table class="w-full text-start">
          <tr class="border-b border-[#2c2c2c]">
            <td class="py-3">{{ $t('balance') }}</td>
            <td class="text-end font-semibold text-red-500">
              {{ formatBalance(balance) }} {{ token }}
            </td>
          </tr>
          <tr class="border-b border-[#2c2c2c]">
            <td class="py-3">{{ $t('withdrawFrom') }}</td>
            <td class="text-end font-semibold text-white">
              {{ formatBalance(minWithdrawal) }} {{ token }}
            </td>
          </tr>
          <tr>
            <td class="py-3">{{ $t('fee') }}</td>
            <td class="text-end font-semibold text-white">
              {{ formatBalance(withdrawalFee) }} {{ token }}
            </td>
          </tr>
        </table>
      </div>

      <p class="text-center w-full text-gray-400">
        {{ $t('feesAndLimits') }}
        <span class="font-semibold">{{ token }}</span> {{ $t('inTheNetwork') }}
        <span class="font-semibold">{{ chainFullName }} - {{ chain }}</span>.
      </p>

      <p v-if="errorMessage" class="text-red-500 text-center mt-4">{{ errorMessage }}</p>
    </div>

    <!-- Button at bottom -->
    <UButton
      :to="`/`"
      class="bottom-1 w-[calc(100%-2rem)] mb-2 fixed rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
    >
      {{ $t('back') }}
    </UButton>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import type { Token, Chain } from '@/stores/useTokenStore'

// ===========================
// SETUP & INITIALIZATION
// ===========================

const route = useRoute()

// API & Store
const { getTokenBySymbol, getChainsForToken } = useTokenApi()
const balanceStore = useBalanceStore()
const { isLoadingBalances, balancesError } = storeToRefs(balanceStore)

// ===========================
// LOCAL STATE
// ===========================

const token = ref('')
const chain = ref('')
const selectedToken = ref<Token | null>(null)
const selectedChain = ref<Chain | null>(null)
const initialLoadComplete = ref(false)

// ===========================
// COMPUTED PROPERTIES
// ===========================

const isLoading = computed(() => 
  (isLoadingBalances.value) && !initialLoadComplete.value
)

const errorMessage = computed(() => balancesError.value)

const balance = computed(() => 
  balanceStore.getAvailableBalance(token.value)
)

const withdrawalFee = computed(() => 
  selectedToken.value?.withdrawalFee || 0
)

const minWithdrawal = computed(() => 
  selectedToken.value?.minWithdrawal || 0
)

const chainFullName = computed(() => 
  selectedChain.value?.fullName || chain.value
)

const tokenImage = computed(() => {
  if (!selectedToken.value) return ''
  const tokenData = selectedToken.value
  
  if (tokenData.imageBase64 && tokenData.imageType) {
    return `data:${tokenData.imageType};base64,${tokenData.imageBase64}`
  }
  
  return tokenData.imageDataUrl || tokenData.icon || ''
})

// ===========================
// METHODS
// ===========================

/**
 * Format balance with appropriate decimals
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
 * Handle image loading errors
 */
const handleImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  target.src = `https://via.placeholder.com/48/333/fff?text=${token.value}`
}

/**
 * Load token and chain data from stores
 */
const loadData = async () => {
  try {
    // Get query params
    const tokenParam = route.query.token as string
    const chainParam = route.query.chain as string

    if (!tokenParam || !chainParam) {
      throw new Error('Token and chain parameters are required')
    }

    token.value = tokenParam
    chain.value = chainParam

    // Find token from store
    const tokenData = getTokenBySymbol(token.value)
    if (!tokenData) {
      throw new Error(`Token ${token.value} not found`)
    }
    selectedToken.value = tokenData

    // Fetch chains for token
    const chains = await getChainsForToken(token.value)
    const chainData = chains.find(c => c.name === chain.value)
    
    if (chainData) {
      selectedChain.value = chainData
    }

    // Fetch balance from store
    await balanceStore.fetchBalances()

  } catch (error: any) {
    console.error('[InsufficientFunds] Load error:', error)
    // Error is already set in store
  } finally {
    initialLoadComplete.value = true
  }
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
      window.history.back()
    })
  }
})

// Declare global types
declare global {
  interface Window {
    Telegram?: any
  }
}
</script>