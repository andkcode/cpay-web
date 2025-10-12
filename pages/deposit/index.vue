<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <!-- Search Bar -->
    <section class="flex flex-col items-center w-full mb-2">
      <h2
        class="text-base font-semibold flex self-start uppercase text-[#9b9b9b] pb-4"
      >
        {{ $t('depositCrypto') }}
      </h2>

      <div
        class="flex items-center border-2 w-full bg-transparent rounded-[0.7rem] border-[#2c2c2c] transition-all duration-200 focus-within:border-blue-600"
      >
        <UIcon
          name="iconamoon:search-fill"
          class="mx-4 text-[1.5rem] text-[#9b9b9b]"
        />
        <input
          v-model="search"
          type="text"
          @focus="isFocused = true"
          @blur="isFocused = false"
          :placeholder="isFocused ? '' : `${$t('searchCoin')}`"
          class="w-full text-white py-3 outline-none bg-transparent"
        />
      </div>
    </section>

    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full py-8"
    >
      <Spinner />
      <span class="text-gray-400 mt-2">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="flex flex-col items-center text-center py-4">
      <p class="text-red-500 mb-3">{{ $t('errorLoadingData') }}</p>
      <button
        @click="retryLoad"
        class="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
      >
        {{ $t('retry') }}
      </button>
    </div>

    <!-- Empty State -->
    <div v-else-if="!filteredTokens.length && !search" class="text-gray-400 text-center py-8">
      {{ $t('noTokensAvailable') }}
    </div>

    <!-- No Search Results -->
    <div v-else-if="!filteredTokens.length && search" class="text-gray-400 text-center py-8">
      {{ $t('noMatchingTokens') }}
    </div>

    <!-- Token List -->
    <section v-else class="flex flex-col w-full overflow-y-auto">
      <div
        v-for="token in filteredTokens"
        :key="token.id"
        class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors"
        @click="handleTokenSelect(token)"
      >
        <img
          :src="getTokenImage(token)"
          :alt="token.name"
          class="w-10 h-10 rounded-full object-cover"
          @error="handleImageError"
        />

        <div
          class="flex flex-1 justify-between items-center border-b border-[#313131] py-3 group"
        >
          <div class="flex-1">
            <p class="font-semibold">{{ token.symbol }}</p>
            <p class="text-[#9b9b9b] text-sm">{{ token.name }}</p>
          </div>

          <!-- Balance Display (optional) -->
          <div v-if="showBalances && tokenBalance(token.symbol) > 0" class="mr-3 text-right">
            <p class="text-sm font-medium">{{ formatBalance(tokenBalance(token.symbol)) }}</p>
            <p class="text-xs text-gray-400">{{ $t('available') }}</p>
          </div>

          <div
            class="flex flex-col items-end group-hover:bg-blue-700 rounded-full duration-200 transition-colors group-active:bg-blue-800"
          >
            <UIcon
              name="iconamoon:arrow-right-2"
              class="text-gray-400 text-[1.3rem] py-2 px-2 rounded-full duration-200 group-hover:text-white group-active:text-white"
            />
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import type { Token } from '@/stores/useTokenStore'

// Props (optional)
interface Props {
  showBalances?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showBalances: false,
})

// Router
const router = useRouter()

// Stores
const tokenStore = useTokenStore()
const balanceStore = useBalanceStore()

// Reactive store refs
const { tokens, isLoadingTokens, tokensError } = storeToRefs(tokenStore)
const { balances, isLoadingBalances, balancesError } = storeToRefs(balanceStore)

// Local state
const search = ref<string>('')
const isFocused = ref<boolean>(false)

// Telegram WebApp cleanup
let telegramCleanup: (() => void) | null = null

/**
 * Computed: Combined loading state
 */
const isLoading = computed<boolean>(() => {
  return isLoadingTokens.value || (props.showBalances && isLoadingBalances.value)
})

/**
 * Computed: Combined error state
 */
const error = computed<string | null>(() => {
  return tokensError.value || (props.showBalances ? balancesError.value : null)
})

/**
 * Computed: Filter tokens by search query
 */
const filteredTokens = computed<Token[]>(() => {
  if (!tokens.value || tokens.value.length === 0) return []
  if (!search.value.trim()) return tokens.value

  const searchLower = search.value.toLowerCase().trim()
  return tokens.value.filter(
    (token) =>
      token.symbol.toLowerCase().includes(searchLower) ||
      token.name.toLowerCase().includes(searchLower)
  )
})

/**
 * Get token image with fallback
 */
const getTokenImage = (token: Token): string => {
  if (token.imageBase64 && token.imageType) {
    return `data:${token.imageType};base64,${token.imageBase64}`
  }
  return '/images/default-token.png'
}

/**
 * Handle image load error
 */
const handleImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  target.src = '/images/default-token.png'
}

/**
 * Get available balance for token symbol
 */
const tokenBalance = (symbol: string): number => {
  if (!props.showBalances) return 0
  return balanceStore.getAvailableBalance(symbol)
}

/**
 * Format balance for display
 */
const formatBalance = (balance: number): string => {
  if (balance === 0) return '0'
  if (balance < 0.01) return balance.toFixed(6)
  if (balance < 1) return balance.toFixed(4)
  return balance.toFixed(2)
}

/**
 * Retry loading data
 */
const retryLoad = async () => {
  try {
    await loadData(true)
  } catch (err) {
    console.error('Retry failed:', err)
  }
}

/**
 * Navigate to chain selection page
 */
const handleTokenSelect = (token: Token) => {
  router.push({
    path: '/deposit/chain',
    query: { token: token.symbol },
  })
}

/**
 * Load all required data
 */
const loadData = async (force = false) => {
  try {
    const promises: Promise<any>[] = [
      tokenStore.fetchTokens({ force }),
    ]

    // Load balances only if showBalances prop is true
    if (props.showBalances) {
      promises.push(balanceStore.fetchBalances({ force }))
    }

    await Promise.all(promises)
  } catch (err) {
    console.error('Failed to load data:', err)
    throw err
  }
}

/**
 * Setup Telegram WebApp
 */
const setupTelegramWebApp = () => {
  if (typeof window === 'undefined' || !window.Telegram?.WebApp) return

  const WebApp = window.Telegram.WebApp
  WebApp.ready()
  WebApp.expand()
  WebApp.BackButton.show()

  const handleBack = () => {
    router.push('/')
  }

  WebApp.BackButton.onClick(handleBack)

  // Return cleanup function
  telegramCleanup = () => {
    WebApp.BackButton.offClick(handleBack)
    WebApp.BackButton.hide()
  }
}

/**
 * Component Mount
 */
onMounted(async () => {
  // Setup Telegram WebApp
  setupTelegramWebApp()

  // Load data
  try {
    await loadData()
  } catch (err) {
    console.error('Failed to load initial data:', err)
  }
})

/**
 * Component Unmount
 */
onUnmounted(() => {
  // Cleanup Telegram WebApp handlers
  if (telegramCleanup) {
    telegramCleanup()
  }
})
</script>

<style scoped>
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

/* Fix input autofill background */
input:-webkit-autofill,
input:-webkit-autofill:hover,
input:-webkit-autofill:focus {
  -webkit-text-fill-color: white;
  -webkit-box-shadow: 0 0 0px 1000px transparent inset;
  transition: background-color 5000s ease-in-out 0s;
}
</style>