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
          <UButton
            to="/deposit"
            icon="ic:round-call-received"
            class="flex flex-col items-center justify-center bg-blue-800 active:bg-blue-700 hover:bg-blue-700 text-white rounded-full p-2 transition-colors duration-200"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{ $t('deposit') }}</span>

          <!-- Withdraw -->
          <UButton
            to="/withdraw"
            icon="ic:round-call-made"
            class="flex flex-col items-center justify-center bg-blue-800 active:bg-blue-700 hover:bg-blue-700 text-white rounded-full p-2 transition-colors duration-200"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{ $t('withdraw') }}</span>

          <!-- History -->
          <UButton
            to="/history"
            icon="octicon:history-24"
            class="flex flex-col items-center justify-center bg-blue-800 active:bg-blue-700 hover:bg-blue-700 text-white rounded-full p-2 transition-colors duration-200"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{ $t('history') }}</span>
        </div>
      </section>

      <!-- Asset list -->
      <CryptoAssets :showBalance="showBalance" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'

// ===========================
// API & Stores
// ===========================
const route = useRoute()
const balanceStore = useBalanceStore()
const tokenStore = useTokenStore()
const { getAllTokens } = useTokenApi()

const { balances, isLoadingBalances, balancesError } = storeToRefs(balanceStore)
const { tokens } = storeToRefs(tokenStore)

// ===========================
// Local State
// ===========================
const showBalance = ref(true)
const hidedBalance = '•••'

// ===========================
// Computed
// ===========================
const isLoading = computed(() =>
  isLoadingBalances.value || tokenStore.isLoading
)

const totalBalanceUsd = computed(() => {
  if (!balances.value || tokens.value.length === 0) return 0

  const uniqueTokens = Array.from(new Map(tokens.value.map(t => [t.symbol, t])).values())
  return uniqueTokens.reduce((total, token) => {
    const balance = balanceStore.getAvailableBalance(token.symbol)
    return total + (balance * (token.price || 0))
  }, 0)
})

// ===========================
// Methods
// ===========================
function formatBalance(value: number): string {
  if (!value || isNaN(value)) return '0.00'
  return value.toFixed(2).replace(/\.00$/, '')
}

function toggleShowBalance() {
  showBalance.value = !showBalance.value
}

function updateBackButton() {
  if (!process.client || !window.Telegram?.WebApp) return
  const WebApp = window.Telegram.WebApp
  if (route.path === '/') {
    WebApp.BackButton.hide()
  } else {
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => WebApp.close())
  }
}

async function loadData() {
  try {
    // Populate token store and balances
    await Promise.all([
      tokenStore.fetchTokens(),
      balanceStore.fetchBalances()
    ])
  } catch (err) {
    console.error('[WalletHome] Failed to load data:', err)
  }
}

// ===========================
// Lifecycle
// ===========================
onMounted(async () => {
  await loadData()
  if (process.client && window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    updateBackButton()
  }
})

// Watch route for back button
watch(() => route.path, () => updateBackButton())

// Auto-refresh balances every 30 seconds
let refreshInterval: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  refreshInterval = setInterval(() => {
    if (document.visibilityState === 'visible') {
      balanceStore.fetchBalances({ force: true }).catch(err => {
        console.warn('[WalletHome] Background refresh failed:', err)
      })
    }
  }, 30000)
})

onUnmounted(() => {
  if (refreshInterval) clearInterval(refreshInterval)
})

// Global type
declare global {
  interface Window {
    Telegram?: any
  }
}
</script>
