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
    <div v-if="hasError" class="flex flex-col items-center text-center py-4">
      <p class="text-red-500 mb-3">{{ $t('errorLoadingData') }}</p>
      <button
        @click="handleRetry"
        class="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
      >
        {{ $t('retry') }}
      </button>
    </div>

    <!-- Empty State -->
    <div v-else-if="!filteredAssets.length && !search" class="text-gray-400 text-center py-8">
      {{ $t('noTokensAvailable') }}
    </div>

    <!-- No Search Results -->
    <div v-else-if="!filteredAssets.length && search" class="text-gray-400 text-center py-8">
      {{ $t('noMatchingTokens') }}
    </div>

    <!-- Token List -->
    <section v-else class="flex flex-col w-full overflow-y-auto">
      <div
        v-for="token in filteredAssets"
        :key="token.symbol"
        class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors"
        @click="handleTokenSelect(token)"
      >
        <img
          :src="getTokenIcon(token.symbol)"
          :alt="token.name"
          class="w-10 h-10 rounded-full object-cover"
        />

        <div
          class="flex flex-1 justify-between items-center border-b border-[#313131] py-3 group"
        >
          <div class="flex-1">
            <p class="font-semibold">{{ token.symbol }}</p>
            <p class="text-[#9b9b9b] text-sm">{{ token.name }}</p>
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
import { Token } from '~/composables/useTokenApi'

const router = useRouter()
const search = ref<string>('')
const isFocused = ref<boolean>(false)

const tokenStore = useTokenStore()
const balanceStore = useBalanceStore()
const { allTokens, isLoadingTokens, tokensError } = storeToRefs(tokenStore)
const { isLoadingBalances, balancesError } = storeToRefs(balanceStore)
const { getBalanceItem } = balanceStore
const { getTokenIcon } = tokenStore

const isLoading = computed(() => 
  isLoadingTokens.value || isLoadingBalances.value
)

const hasError = computed(() => 
  !!tokensError.value || !!balancesError.value
)

const errorMessage = computed(() => 
  tokensError.value || balancesError.value || 'Unknown error'
)

  const handleTokenSelect = (token: Token | null) => {
    if (!token?.symbol) return
    router.push({
      path: '/deposit/chain',
      query: { token: token.symbol },
    })
  }

const filteredAssets = computed(() => {
  if (!allTokens.value?.length) return []

  return allTokens.value
    .filter(token =>
      token.symbol.toLowerCase().includes(search.value.toLowerCase()) ||
      token.name.toLowerCase().includes(search.value.toLowerCase())
    )
    .map(token => {
      const balance = getBalanceItem(token.symbol)
      return {
        ...token,
        available: balance?.available ?? 0,
      }
    })
})

async function handleRetry(): Promise<void> {
  try {
    await Promise.all([
      tokenStore.fetchTokens({ force: true }),
      balanceStore.fetchBalances({ force: true }),
    ])
  } catch (error) {
    console.error('Retry failed:', error)
  }
}

onMounted(async () => {
  try {
    await Promise.all([
      tokenStore.fetchTokens(),
      balanceStore.fetchBalances(),
    ])
    console.log('Tokens loaded:', allTokens.value)
  } catch (error) {
    console.error('Failed to fetch assets:', error)
  }
})

watch(allTokens, async (newTokens) => {
  if (newTokens?.length && !balanceStore.hasBalances) {
    await balanceStore.fetchBalances()
  }
}, { deep: true })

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