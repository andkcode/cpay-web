<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <section class="flex flex-col items-center w-full mb-2">
      <h2 class="text-base font-semibold flex self-start uppercase text-[#9b9b9b]">
        {{ $t('chooseNetwork') }}
      </h2>
    </section>

    <!-- Loading State -->
    <div v-if="isLoadingChains" class="flex flex-col items-center justify-center w-full py-8">
      <Spinner />
      <span class="text-gray-400 mt-2">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="chainsError" class="text-red-500 text-center py-4">
      <p class="mb-2">{{ $t('errorLoadingNetworks') }}</p>
      <button 
        @click="retryLoad"
        class="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
      >
        {{ $t('retry') }}
      </button>
    </div>

    <!-- Empty State -->
    <div v-else-if="!filteredChains.length && !search" class="text-gray-400 text-center py-8">
      {{ $t('noNetworksAvailable') }}
    </div>

    <!-- No Search Results -->
    <div v-else-if="!filteredChains.length && search" class="text-gray-400 text-center py-8">
      {{ $t('noMatchingNetworks') }}
    </div>

    <!-- Chain List -->
    <section v-else class="flex flex-col w-full overflow-y-auto">
      <div
        v-for="chain in filteredChains"
        :key="chain.id"
        class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors group"
        @click="selectChain(chain)"
      >
        <img
          :src="getChainImage(chain)"
          :alt="chain.fullName"
          class="w-10 h-10 rounded-full object-cover"
          @error="handleImageError"
        />
        <div
          class="flex flex-1 justify-between items-center border-b border-[#313131] py-3 group"
        >
          <div>
            <p class="font-semibold">{{ chain.fullName }}</p>
            <p class="text-gray-400 text-[0.8rem]">{{ chain.name }}</p>
            <p v-if="chain.isTestnet" class="text-yellow-500 text-[0.7rem] mt-0.5">
              {{ $t('testnet') }}
            </p>
          </div>
          <div
            class="flex flex-col items-end group-hover:bg-blue-600 rounded-full duration-200 transition-colors group-active:bg-blue-800"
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
import { useRoute, useRouter } from 'vue-router'
import Spinner from '@/components/Spinner.vue'
import { useTokenApi } from '@/composables/useTokenApi'
import type { Chain } from '@/stores/useTokenStore'

// Router & Route
const route = useRoute()
const router = useRouter()

// Composable API
const tokenApi = useTokenApi()

// Local State
const tokenSymbol = ref<string>('')
const search = ref<string>('')

// Telegram WebApp cleanup function
let telegramCleanup: (() => void) | null = null

/**
 * Computed: Get chains for current token from cache
 */
const chains = computed<Chain[]>(() => {
  if (!tokenSymbol.value) return []
  return tokenApi.getCachedChains(tokenSymbol.value) ?? []
})

/**
 * Computed: Check if chains are loading
 */
const isLoadingChains = computed<boolean>(() => {
  if (!tokenSymbol.value) return false
  return tokenApi.isChainLoading(tokenSymbol.value)
})

/**
 * Computed: Get chains error
 */
const chainsError = computed<string | null>(() => {
  if (!tokenSymbol.value) return null
  return tokenApi.getCachedChains(tokenSymbol.value) === undefined && !isLoadingChains.value
    ? 'Failed to load networks'
    : null
})

/**
 * Computed: Filter chains by search
 */
const filteredChains = computed<Chain[]>(() => {
  if (!search.value.trim()) return chains.value

  const searchLower = search.value.toLowerCase().trim()
  return chains.value.filter(
    (chain) =>
      chain.name.toLowerCase().includes(searchLower) ||
      chain.fullName.toLowerCase().includes(searchLower) ||
      chain.symbol.toLowerCase().includes(searchLower)
  )
})

/**
 * Get chain image with fallback
 */
const getChainImage = (chain: Chain): string => {
  if (chain.imageBase64 && chain.imageType) {
    return `data:${chain.imageType};base64,${chain.imageBase64}`
  }
  return '/images/default-chain.png'
}

/**
 * Handle image load error
 */
const handleImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  target.src = '/images/default-chain.png'
}

/**
 * Retry loading chains
 */
const retryLoad = async () => {
  if (!tokenSymbol.value) return
  
  try {
    await tokenApi.getChainsForToken(tokenSymbol.value, { force: true })
  } catch (err) {
    console.error('Retry failed:', err)
  }
}

/**
 * Navigate to deposit address page
 */
const selectChain = (chain: Chain) => {
  router.push({
    path: '/deposit/address',
    query: {
      token: tokenSymbol.value,
      chain: chain.name,
      chainId: chain.id.toString(),
    },
  })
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
    router.back()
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
  // Get token from query params
  const token = route.query.token as string
  
  if (!token) {
    console.warn('No token symbol in query params, redirecting to deposit page')
    router.push('/deposit')
    return
  }

  tokenSymbol.value = token

  // Setup Telegram WebApp
  setupTelegramWebApp()

  // Fetch chains for token
  try {
    await tokenApi.getChainsForToken(token)
  } catch (err) {
    console.error('Failed to fetch chains:', err)
    // Error is handled by computed chainsError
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
</style>