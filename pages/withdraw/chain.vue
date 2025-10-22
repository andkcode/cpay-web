<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <section class="flex flex-col items-center w-full mb-2">
      <h2 class="text-base font-semibold flex self-start uppercase text-[#9b9b9b]">
        {{ $t('chooseNetwork') }}
      </h2>
    </section>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center w-full py-8">
      <Spinner />
      <span class="text-gray-400 mt-2">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="chainsError" class="text-red-500 text-center py-4">
      <p class="mb-2">{{ chainsError }}</p>
      <button 
        @click="handleRetry"
        class="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
      >
        {{ $t('retry') }}
      </button>
    </div>

    <!-- No Token Selected -->
    <div v-else-if="!currentToken" class="text-gray-400 text-center py-8">
      {{ $t('noTokenSelected') }}
    </div>

    <!-- Empty State -->
    <div v-else-if="!chains.length" class="text-gray-400 text-center py-8">
      {{ $t('noNetworksAvailable') }}
    </div>

    <!-- Chain List -->
    <section v-else class="flex flex-col w-full overflow-y-auto">
      <div
        v-for="chain in chains"
        :key="`${chain.id}-${chain.name}`"
        class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors group"
        @click="handleChainSelect(chain)"
      >
        <img
          :src="tokenStore.getChainIcon(chain.name)"
          :alt="chain.name"
          class="w-10 h-10 rounded-full object-cover"
        />
        <div class="flex flex-1 justify-between items-center border-b border-[#313131] py-3 group">
          <div>
            <p class="font-semibold">{{ chain.fullName }}</p>
            <p class="text-gray-400 text-[0.8rem]">{{ chain.name }}</p>
            <p v-if="chain.isTestnet" class="text-yellow-500 text-[0.7rem] mt-0.5">
              {{ $t('testnet') }}
            </p>
          </div>
          <div class="flex flex-col items-end group-hover:bg-blue-600 rounded-full duration-200 transition-colors group-active:bg-blue-800">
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
import { computed, onMounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import type { Chain, Token } from '@/composables/useTokenApi'

const router = useRouter()
const route = useRoute()
const tokenStore = useTokenStore()
const balanceStore = useBalanceStore()

// --- Reactive States ---
const isLoading = ref(true)

// --- Pinia Refs ---
const { chainsError, hasTokens } = storeToRefs(tokenStore)

// --- Computed: current token object ---
const currentTokenSymbol = computed(() => (route.query.token as string) || tokenStore.tokenSymbols[0] || null)
const currentToken = computed<Token | null>(() => {
  if (!currentTokenSymbol.value) return null
  return tokenStore.getTokenBySymbol(currentTokenSymbol.value)
})

// --- Computed: chains for selected token ---
const chains = computed(() => {
  if (!currentToken.value) return []
  return tokenStore.getTokenChains(currentToken.value.symbol) || []
})

// --- Handlers ---
const handleChainSelect = (chain: Chain) => {
  if (!currentToken.value) return

  const available = balanceStore.getAvailableBalance(currentToken.value.symbol)
  if (available <= currentToken.value.withdrawalFee) {
    router.push({
      path: '/withdraw/not-enough-balance',
      query: {
        token: currentToken.value.symbol,
        chain: chain.name,
      },
    })
    return
  }

  router.push({
    path: '/withdraw/address',
    query: {
      token: currentToken.value.symbol,
      chain: chain.name,
      chainId: chain.id.toString(),
    },
  })
}

const handleRetry = async () => {
  if (!currentToken.value) return
  await tokenStore.refreshChains(currentToken.value.symbol)
}

// --- Lifecycle: fetch tokens & chains ---
onMounted(async () => {
  try {
    isLoading.value = true
    if (!hasTokens.value) {
      await tokenStore.fetchTokens()
    }

    if (currentToken.value) {
      await tokenStore.fetchChains(currentToken.value.symbol)
    } else {
      tokenStore.setChainsError('No token selected')
    }
  } finally {
    isLoading.value = false
  }
})
</script>
