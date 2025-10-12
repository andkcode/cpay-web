<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <!-- Header -->
    <section class="flex flex-col items-center w-full mb-4">
      <h2 class="text-base font-semibold uppercase flex self-start text-[#9b9b9b]">
        {{ $t('chooseNetwork') }}
      </h2>
    </section>

    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full py-12"
    >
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

    <!-- Empty State -->
    <div
      v-else-if="!hasChains"
      class="flex flex-col items-center justify-center py-12 text-[#9b9b9b]"
    >
      <p>{{ $t('noChainsAvailable') }}</p>
    </div>

    <!-- Chain List -->
    <section v-else class="flex flex-col w-full overflow-y-auto space-y-1">
      <div
        v-for="chain in filteredChains"
        :key="chain.id"
        class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors"
        @click="selectChain(chain)"
      >
        <!-- Chain Icon -->
        <img
          v-if="getChainImage(chain)"
          :src="getChainImage(chain)"
          :alt="chain.fullName"
          class="w-10 h-10 rounded-full object-cover flex-shrink-0"
        />
        <div
          v-else
          class="w-10 h-10 rounded-full bg-[#2c2c2c] flex items-center justify-center flex-shrink-0"
        >
          <span class="text-xs text-[#9b9b9b] font-semibold">
            {{ chain.symbol || chain.name.slice(0, 2).toUpperCase() }}
          </span>
        </div>

        <!-- Chain Info Row -->
        <div
          class="flex flex-1 justify-between items-center border-b border-[#313131] py-3 group"
        >
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-white">{{ chain.fullName }}</p>
            <p class="text-[#9b9b9b] text-sm">
              {{ chain.name }}
              <span v-if="chain.isTestnet" class="text-yellow-500 ml-1">(Testnet)</span>
            </p>
          </div>
          <div
            class="flex flex-col items-end group-hover:bg-blue-600 rounded-full duration-200 transition-colors group-active:bg-blue-800"
          >
            <UIcon
              name="iconamoon:arrow-right-2"
              class="text-[#9b9b9b] text-[1.3rem] py-2 px-2 rounded-full duration-200 group-hover:text-white group-active:text-white"
            />
          </div>
        </div>
      </div>
    </section>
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

// Types
import type { Chain, Token } from '@/stores/useTokenStore'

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
const search = ref('')
const isLoading = ref(false)
const initError = ref<string | null>(null)

// ===== Computed Properties =====

// Selected token
const selectedToken = computed<Token | undefined>(() => {
  return tokenStore.getTokenBySymbol(tokenSymbol.value)
})

// Available chains for selected token
const availableChains = computed<Chain[]>(() => {
  return tokenStore.getCachedChains(tokenSymbol.value) || []
})

// Filtered chains (by search)
const filteredChains = computed(() => {
  if (!search.value) return availableChains.value
  
  const searchLower = search.value.toLowerCase()
  return availableChains.value.filter(
    chain =>
      chain.name.toLowerCase().includes(searchLower) ||
      chain.fullName.toLowerCase().includes(searchLower) ||
      chain.symbol.toLowerCase().includes(searchLower)
  )
})

// Check if chains are available
const hasChains = computed(() => availableChains.value.length > 0)

// Get available balance for token
const availableBalance = computed(() => {
  return balanceStore.getAvailableBalance(tokenSymbol.value)
})

// Token data
const minWithdrawal = computed(() => selectedToken.value?.minWithdrawal ?? 0)

// ===== Methods =====

/**
 * Get chain image (convert base64 to data URL)
 */
function getChainImage(chain: Chain): string {
  if (!chain.imageBase64) return ''
  const imageType = chain.imageType || 'image/png'
  return `data:${imageType};base64,${chain.imageBase64}`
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

  // Get token from query
  tokenSymbol.value = (route.query.token as string) || ''

  if (!tokenSymbol.value) {
    router.push('/withdraw')
    return
  }

  isLoading.value = true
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
      // Fetch balances (if not cached)
      balanceStore.fetchBalances().catch(err => {
        console.error('Failed to fetch balances:', err)
        // Don't fail the whole page if balances fail
      }),
    ])

    // Validate that token exists
    if (!selectedToken.value) {
      throw new Error(`${t('tokenNotFound')}: ${tokenSymbol.value}`)
    }

    // Check if chains are available
    if (!hasChains.value) {
      throw new Error(t('noChainsAvailableForToken'))
    }

  } catch (err: any) {
    console.error('Initialization error:', err)
    initError.value = err?.message || t('failedToLoadData')
  } finally {
    isLoading.value = false
  }
}

/**
 * Retry initialization
 */
async function retryInit() {
  await initializePage()
}

/**
 * Select chain and navigate to address page
 */
function selectChain(chain: Chain) {
  // Check if chain is testnet in production
  if (chain.isTestnet && !import.meta.dev) {
    // Show error or skip testnet chains
    console.warn('Testnet chain not available in production')
    return
  }

  // Check if balance is sufficient
  if (availableBalance.value < minWithdrawal.value) {
    router.push({
      path: '/withdraw/not-enough-balance',
      query: {
        token: tokenSymbol.value,
        chain: chain.name,
        minAmount: minWithdrawal.value.toString(),
        available: availableBalance.value.toString(),
      },
    })
    return
  }

  // Navigate to address input page
  router.push({
    path: '/withdraw/address',
    query: {
      token: tokenSymbol.value,
      chain: chain.name,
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
      router.push('/withdraw')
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
/* Custom scrollbar */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-thumb {
  background: #444;
  border-radius: 4px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

/* Hover effects */
.group:hover {
  background-color: rgba(59, 130, 246, 0.05);
}

.group:active {
  background-color: rgba(59, 130, 246, 0.1);
}
</style>