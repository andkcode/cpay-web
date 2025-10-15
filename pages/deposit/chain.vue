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
    <div v-else-if="hasError" class="text-red-500 text-center py-4">
      <p class="mb-2">{{ errorMessage }}</p>
      <button 
        @click="handleRetry"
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
        :key="chain.name"
        class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors group"
        @click="handleChainSelect(chain)"
      >
        <img
          :src="getChainIcon(chain.name)"
          :alt="chain.name"
          class="w-10 h-10 rounded-full object-cover"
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
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import { useTokenStore } from '@/stores/useTokenStore'
import type { Chain } from '@/composables/useTokenApi'

const router = useRouter()
const search = ref<string>('')

const tokenStore = useTokenStore()
const { chainsError, tokenSymbols } = storeToRefs(tokenStore)
const { getChainIcon, fetchChains } = tokenStore

const isLoading = computed(() => 
 tokenStore.isLoadingChains
)

const hasError = computed(() => 
  !!chainsError.value 
)

const errorMessage = computed(() => 
  chainsError.value || 'Unknown error'
)

const filteredChains = computed(() => {
  const symbol = tokenSymbols.value?.[0]
  if (!symbol || !tokenStore.tokenChains[symbol]) return []
  return tokenStore.tokenChains[symbol].filter((chain) =>
    chain.name.toLowerCase().includes(search.value.toLowerCase()) ||
    chain.symbol.toLowerCase().includes(search.value.toLowerCase())
  )
})

const handleChainSelect = (chain: Chain) => {
  const symbol = tokenSymbols.value?.[0]
  if (!symbol) return
  router.push({
    path: '/deposit/address',
    query: {
      token: symbol,
      chain: chain.name,
      chainId: chain.id.toString(),
    },
  })
}

async function handleRetry() {
  try {
    const symbol = tokenSymbols.value?.[0]
    if (!symbol) return
    await fetchChains(symbol)
  } catch (error) {
    console.error('Retry failed:', error)
  }
}

onMounted(async () => {
  try {
    const symbol = tokenSymbols.value?.[0]
    if (!symbol) return
    await fetchChains(symbol)
  } catch (error) {
    console.error('Failed to fetch chains:', error)
  }
})
</script>