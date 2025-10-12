<template>
  <div class="min-h-screen bg-[#0a0a0a] text-white pb-20">
    <!-- Header -->
    <header class="sticky top-0 z-50 bg-[#0a0a0a]/95 backdrop-blur-sm border-b border-[#282828]">
      <div class="container mx-auto px-4 py-4">
        <div class="flex items-center justify-between">
          <button
            @click="router.back()"
            class="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <UIcon name="radix-icons:arrow-left" class="w-5 h-5" />
          </button>
          
          <h1 class="text-xl font-semibold">{{ token?.name || $t('asset') }}</h1>
          
          <div class="w-10"></div>
        </div>
      </div>
    </header>

    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center min-h-[60vh]"
    >
      <Spinner />
      <span class="text-gray-400 mt-2">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div
      v-else-if="hasError"
      class="flex flex-col items-center justify-center min-h-[60vh] px-4"
    >
      <div class="bg-red-500/10 rounded-lg p-6 max-w-md w-full">
        <p class="text-red-500 text-center mb-4">{{ errorMessage }}</p>
        <button
          @click="handleRetry"
          class="w-full px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded transition-colors"
        >
          {{ $t('retry') }}
        </button>
      </div>
    </div>

    <!-- Token Not Found -->
    <div
      v-else-if="!token"
      class="flex flex-col items-center justify-center min-h-[60vh] px-4"
    >
      <UIcon name="radix-icons:exclamation-triangle" class="w-16 h-16 text-gray-500 mb-4" />
      <p class="text-gray-400 text-center">{{ $t('tokenNotFound') }}</p>
      <button
        @click="router.push('/')"
        class="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
      >
        {{ $t('goHome') }}
      </button>
    </div>

    <!-- Main Content -->
    <main v-else class="container mx-auto px-4">
      <!-- Token Info -->
      <section class="flex flex-col items-center py-6 space-y-4">
        <!-- Token Icon -->
        <div class="w-20 h-20 rounded-full bg-white flex items-center justify-center overflow-hidden">
          <img
            :src="tokenIcon"
            :alt="token.symbol"
            class="w-20 h-20"
            @error="handleImageError"
          />
        </div>

        <!-- Balance Section -->
        <div class="text-center space-y-2 w-full max-w-md">
          <h2 class="text-lg text-gray-400">
            {{ $t('your') }} {{ token.name }} {{ $t('balance') }}
          </h2>
          
          <!-- USD Balance -->
          <div class="relative flex flex-col items-center space-y-1">
            <h1 class="text-4xl font-bold text-white">
              {{ showBalance ? '$' + formatAmount(usdBalance, 2) : hidedBalance }}
            </h1>

            <!-- Toggle Balance Visibility -->
            <button
              @click="toggleShowBalance"
              class="absolute right-4 top-1 text-[#9b9b9b] hover:text-white transition-colors"
            >
              <UIcon
                :name="showBalance ? 'famicons:eye' : 'famicons:eye-off'"
                class="w-5 h-5"
              />
            </button>

            <!-- Token Balance -->
            <h2 class="text-[#9b9b9b] text-lg">
              {{ showBalance ? formatBalance(tokenBalance) + ' ' + token.symbol : hidedBalance }}
            </h2>
          </div>

          <!-- Price Info -->
          <div class="flex items-center justify-center gap-2 text-sm">
            <span class="text-gray-400">${{ formatPrice(token.price) }}</span>
            <span
              :class="{
                'text-green-500': token.changePrice > 0,
                'text-red-500': token.changePrice < 0,
                'text-gray-400': token.changePrice === 0,
              }"
            >
              {{ formatChangePrice(token.changePrice) }}%
            </span>
          </div>
        </div>
      </section>

      <!-- Action Buttons -->
      <section class="flex justify-center items-center gap-8 py-6">
        <button
          @click="handleDepositClick"
          class="flex flex-col items-center gap-2"
        >
          <div class="w-14 h-14 bg-blue-800 hover:bg-blue-700 rounded-full flex items-center justify-center transition-colors">
            <UIcon name="ic:round-call-received" class="w-6 h-6 text-white" />
          </div>
          <span class="text-white font-semibold text-sm">{{ $t('deposit') }}</span>
        </button>

        <button
          @click="handleWithdrawClick"
          class="flex flex-col items-center gap-2"
        >
          <div class="w-14 h-14 bg-blue-800 hover:bg-blue-700 rounded-full flex items-center justify-center transition-colors">
            <UIcon name="ic:round-call-made" class="w-6 h-6 text-white" />
          </div>
          <span class="text-white font-semibold text-sm">{{ $t('withdraw') }}</span>
        </button>
      </section>

      <!-- Transaction History -->
      <section class="mt-6">
        <TransactionHistory
          :show-header="true"
          :is-clickable="true"
          :user-id="userId"
        />
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import TransactionHistory from '@/components/TransactionsHistory.vue'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { useAuthStore } from '@/stores/useAuthStore'
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceApi } from '@/composables/useBalanceApi'

// Route & Router
const route = useRoute()
const router = useRouter()

// Stores
const tokenStore = useTokenStore()
const balanceStore = useBalanceStore()
const authStore = useAuthStore()

// Composables
const { getTokenById } = useTokenApi()
const { getBalances } = useBalanceApi()

// Store refs
const { user } = storeToRefs(authStore)
const { isLoadingTokens, tokensError } = storeToRefs(tokenStore)
const { isLoadingBalances, balancesError } = storeToRefs(balanceStore)

// Local state
const token = ref<any>(null)
const showBalance = ref(true)
const hidedBalance = '•••'
const loading = ref(true)
const error = ref<string | null>(null)

// Computed
const tokenId = computed(() => {
  const id = route.params.id
  return Number(Array.isArray(id) ? id[0] : id)
})

const userId = computed(() => user.value?.telegramId)

const tokenBalance = computed(() => {
  if (!token.value) return 0
  return balanceStore.getAvailableBalance(token.value.symbol)
})

const usdBalance = computed(() => {
  return tokenBalance.value * (token.value?.price || 0)
})

const tokenIcon = computed(() => {
  if (!token.value) return '/images/default-token.svg'
  
  if (token.value.imageBase64 && token.value.imageType) {
    return `data:${token.value.imageType};base64,${token.value.imageBase64}`
  }
  
  return '/images/default-token.svg'
})

const isLoading = computed(() => 
  loading.value || isLoadingTokens.value || isLoadingBalances.value
)

const hasError = computed(() => 
  !!error.value || !!tokensError.value || !!balancesError.value
)

const errorMessage = computed(() => 
  error.value || tokensError.value || balancesError.value || 'Unknown error'
)

// Methods
function toggleShowBalance(): void {
  showBalance.value = !showBalance.value
}

function formatAmount(value: number, decimals = 2): string {
  return Number(value.toFixed(decimals)).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

function formatBalance(value: number, maxDecimals = 8): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  })
}

function formatPrice(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatChangePrice(price: number): string {
  const rounded = Number(price.toFixed(2))
  return rounded > 0 ? `+${rounded}` : rounded.toString()
}

function handleImageError(event: Event): void {
  const img = event.target as HTMLImageElement
  img.src = '/images/default-token.svg'
}

function handleDepositClick(): void {
  router.push({
    path: '/deposit/chain',
    query: { token: token.value?.symbol || '' }
  })
}

function handleWithdrawClick(): void {
  router.push({
    path: '/withdraw/chain',
    query: { token: token.value?.symbol || '' }
  })
}

async function loadAssetData(): Promise<void> {
  if (!tokenId.value || isNaN(tokenId.value)) {
    error.value = 'Invalid token ID'
    loading.value = false
    return
  }

  try {
    loading.value = true
    error.value = null

    // Load token and balance in parallel
    const [tokenData] = await Promise.all([
      getTokenById(tokenId.value),
      balanceStore.fetchBalances()
    ])

    if (!tokenData) {
      error.value = 'Token not found'
      return
    }

    token.value = tokenData
  } catch (err: any) {
    error.value = err?.message || 'Failed to load asset data'
    console.error('Failed to load asset data:', err)
  } finally {
    loading.value = false
  }
}

async function handleRetry(): Promise<void> {
  await loadAssetData()
}

// Lifecycle
onMounted(async () => {
  // Telegram WebApp setup
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => router.back())
  }

  await loadAssetData()
})

// Watch for token ID changes
watch(tokenId, async (newId, oldId) => {
  if (newId !== oldId && newId) {
    await loadAssetData()
  }
})

// Meta
definePageMeta({
  middleware: 'auth',
})
</script>