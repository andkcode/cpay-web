<template>
  <div class="flex flex-col justify-center items-center">
    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full my-6"
    >
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <template v-else>
      <!-- Top balance -->
      <section
        class="flex flex-col items-center justify-items-center w-full mt-6"
      >
        <div class="text-4xl font-bold flex items-center justify-center">
          <UIcon name="pepicons-pop:dollar" class="text-[#9b9b9b]" />
          <h1>
            {{ showBalance ? formatBalance(totalBalanceUsd) : hidedBalance }}
          </h1>
          <UButton
            size="xl"
            :icon="showBalance ? 'famicons:eye' : 'famicons:eye-off'"
            @click="toggleShowBalance"
            class="text-[#9b9b9b] cursor-pointer bg-transparent hover:bg-transparent active:bg-transparent"
          />
        </div>
        <span class="text-[#9b9b9b] text-[1rem] pt-1 flex flex-row">
          {{ $t('totalBalanceIn') }} <CurrencyLink text="USD" />
        </span>
      </section>

      <!-- Actions -->
      <section
        class="flex flex-col items-center justify-center w-full mt-8 mb-12"
      >
        <div class="flex flex-row items-center justify-center space-x-8">
          <!-- Deposit -->
          <button
            class="cursor-pointer flex flex-col items-center justify-center"
          >
            <UButton
              to="/deposit"
              icon="ic:round-call-received"
              class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
            />
            <p class="mt-1 text-white font-semibold text-sm">
              {{ $t('deposit') }}
            </p>
          </button>

          <!-- Withdraw -->
          <button
            class="cursor-pointer flex flex-col items-center justify-center"
          >
            <UButton
              icon="ic:round-call-made"
              to="/withdraw"
              class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
            />
            <p class="mt-1 text-white font-semibold text-sm">
              {{ $t('withdraw') }}
            </p>
          </button>

          <button
            class="cursor-pointer flex flex-col items-center justify-center"
          >
            <UButton
              icon="octicon:history-24"
              to="/history"
              class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
            />
            <p class="mt-1 text-white font-semibold text-sm">
              {{ $t('history') }}
            </p>
          </button>
        </div>
      </section>

      <!-- Asset list -->
      <CryptoAssets :showBalance="showBalance" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'

// ===========================
// SETUP & INITIALIZATION
// ===========================

const route = useRoute()

// API & Store
const { getAllTokens } = useTokenApi()
const balanceStore = useBalanceStore()

// Reactive store values
const { balances, isLoadingBalances, balancesError } = storeToRefs(balanceStore)

// Token store for prices
const tokenStore = useTokenStore()
const { tokens } = storeToRefs(tokenStore)

// ===========================
// LOCAL STATE
// ===========================

const showBalance = ref(true)
const hidedBalance = '•••'

// ===========================
// COMPUTED PROPERTIES
// ===========================

/**
 * Combined loading state
 */
const isLoading = computed(() => 
  isLoadingBalances.value || tokenStore.isLoadingTokens
)

/**
 * Calculate total balance in USD
 */
const totalBalanceUsd = computed(() => {
  if (!balances.value || !tokens.value?.length) return 0

  // Create unique tokens map to avoid duplicates
  const uniqueTokens = Array.from(
    new Map(tokens.value.map(t => [t.symbol, t])).values()
  )

  // Calculate total USD value
  return uniqueTokens.reduce((total, token) => {
    const balance = balanceStore.getAvailableBalance(token.symbol)
    const price = token.price || 0
    return total + (balance * price)
  }, 0)
})

// ===========================
// METHODS
// ===========================

/**
 * Format balance with 2 decimal places
 */
function formatBalance(value: number): string {
  if (!value || isNaN(value)) return '0.00'
  return value.toFixed(2).replace(/\.00$/, '')
}

/**
 * Toggle balance visibility
 */
function toggleShowBalance() {
  showBalance.value = !showBalance.value
}

/**
 * Update Telegram WebApp back button
 */
const updateBackButton = () => {
  if (!process.client || !window.Telegram?.WebApp) return
  
  const WebApp = window.Telegram.WebApp

  if (route.path === '/') {
    WebApp.BackButton.hide()
  } else {
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => {
      WebApp.close()
    })
  }
}

/**
 * Load all data
 */
const loadData = async () => {
  try {
    // Fetch tokens and balances in parallel
    await Promise.all([
      getAllTokens(),
      balanceStore.fetchBalances()
    ])
  } catch (error) {
    console.error('[WalletHome] Failed to load data:', error)
    // Errors are already set in stores
  }
}

// ===========================
// LIFECYCLE HOOKS
// ===========================

onMounted(async () => {
  // Load data
  await loadData()

  // Telegram WebApp integration
  if (process.client && window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    updateBackButton()
  }
})

// Watch route changes for back button
watch(
  () => route.path,
  () => {
    updateBackButton()
  }
)

// Auto-refresh balances every 30 seconds
let refreshInterval: NodeJS.Timeout | null = null

onMounted(() => {
  refreshInterval = setInterval(() => {
    if (document.visibilityState === 'visible') {
      balanceStore.fetchBalances({ force: true }).catch(err => {
        console.warn('Background refresh failed:', err)
      })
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