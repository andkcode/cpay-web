<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <!-- Search Bar -->

    <section class="flex flex-col items-center w-full mb-2">
      <h2
        class="text-base font-semibold uppercase flex self-start text-[#9b9b9b] pb-4"
      >
        {{ $t('withdrawCrypto') }}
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
          class="w-full text-white py-3 outline-none"
        />
      </div>
    </section>
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Coin List -->
    <section class="flex flex-col w-full">
      <div
        v-for="token in filteredAssets"
        :key="token.symbol"
        class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors"
        @click="handleTokenSelect(token)"
      >
        <img
          :src="getTokenIcon(token.symbol)"
          :alt=token.symbol
          class="w-10 h-10 rounded-full"
        />

        <div
          class="flex flex-1 justify-between items-center border-b hover:border-blue-600 duration-200 transition-colors active:border-blue-800 border-[#2c2c2c] py-3 group"
        >
          <div>
            <p class="font-semibold">{{ token.symbol }}</p>
            <p class="text-[#9b9b9b] text-sm">{{ token.name }}</p>
          </div>
          <div class="flex flex-col items-end rounded-full px-2">
            <p class="font-semibold">
              {{  showBalance ? token.available : hidedBalance }}
              {{  showBalance ? token.symbol : '' }}
            </p>
            <p class="text-[#9b9b9b] text-sm">
              {{
                showBalance
                  ? '$' + token.available * token.price
                  : hidedBalance
              }}
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, defineProps } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { useSettingsStore } from '@/stores/useSettingsStore'


const router = useRouter()
const hidedBalance = '•••'
const search = ref<string>('')
const isFocused = ref<boolean>(false)

const tokenStore = useTokenStore()
const settingsStore = useSettingsStore()
const balanceStore = useBalanceStore()
const { allTokens, isLoadingTokens, tokensError } = storeToRefs(tokenStore)
const { getBalanceItem } = balanceStore
const { getTokenIcon } = tokenStore
const { showBalance } = storeToRefs(settingsStore)

const isLoading = computed(() => 
  isLoadingTokens.value
)

const hasError = computed(() => 
  !!tokensError.value 
)

const errorMessage = computed(() => 
  tokensError.value || 'Unknown error'
)

  const handleTokenSelect = (token: Token | null) => {
    if (!token?.symbol) return
    router.push({
      path: '/withdraw/chain',
      query: { token: token.symbol },
    })
  }

const filteredAssets = computed(() => {
  if (!allTokens.value) return []

  return allTokens.value
    .map(token => {
      const balance = getBalanceItem(token.symbol)
      return {
        ...token,
        available: balance ? balance.available : 0,
      }
    })
    .sort((a, b) => b.available * b.price - a.available * a.price)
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
/* Smooth transitions for list items */
.group {
  transition: transform 0.15s ease-out;
}

.group:active {
  transform: scale(0.98);
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-thumb {
  background: #444;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #555;
}
</style>