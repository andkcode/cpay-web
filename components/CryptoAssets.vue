<template>
  <section class="w-full">
    <div class="flex flex-row justify-between items-center">
      <h2 class="text-base font-semibold text-center uppercase text-[#9b9b9b]">
        {{ $t('assets') }}
      </h2>
      <BalanceButton
        :show="showSmallBalances"
        @toggle="showSmallBalances = !showSmallBalances"
      />
    </div>

    <!-- Error State -->
    <div
      v-if="hasError"
      class="flex flex-col items-center justify-center w-full my-6 p-4 bg-red-500/10 rounded-lg"
    >
      <p class="text-red-500 text-sm mb-2">{{ errorMessage }}</p>
      <button
        @click="handleRetry"
        class="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm rounded transition-colors"
      >
        {{ $t('retry') }}
      </button>
    </div>

    <!-- Loading State -->
    <div
      v-else-if="isLoading"
      class="flex flex-col items-center justify-center w-full my-6"
    >
      <Spinner />
      <span class="text-gray-400 mt-2">{{ $t('loading') }}</span>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="filteredAssets.length === 0"
      class="flex flex-col items-center justify-center w-full my-8 text-gray-400"
    >
      <p>{{ $t('no_assets') }}</p>
    </div>

    <!-- Assets List -->
    <ul v-else class="space-y-0 mt-3">
      <li
        v-for="asset in filteredAssets"
        :key="asset.symbol"
        @click="handleTokenClick(asset)"
        class="flex items-center cursor-pointer group"
      >
        <!-- Icon -->
        <img
          :src="getTokenIcon(asset.symbol)"
          :alt="asset.symbol"
          class="w-10 h-10 mr-3 rounded-full"
        />

        <!-- Info -->
        <div
          class="flex flex-1 items-center justify-between border-b border-[#282828] group-hover:border-blue-700 transition-colors py-3"
        >
          <div>
            <p class="font-semibold text-base">{{ asset.name }}</p>
            <div class="flex flex-row items-center gap-1">
              <span class="text-sm text-[#9b9b9b]">{{ formatTokenPrice(asset.price) }} </span>
              <span
                :class="{
                  'text-green-500': asset.changePrice > 0,
                  'text-red-500': asset.changePrice < 0,
                  'text-gray-400': asset.changePrice === 0,
                }"
                class="text-sm"
              >
                {{ asset.changePrice.toFixed(2) }}%
              </span>
            </div>
          </div>

          <div class="text-right">
            <p class="font-semibold text-base">
              {{ showBalance ? formatTokenBalance(asset.available) : hidedBalance }}
              {{ showBalance ? asset.symbol : '' }}
            </p>
            <p class="text-sm text-[#9b9b9b]">
              {{
                showBalance ? '$' + formatTokenBalance(asset.available * asset.price) : hidedBalance
              }}
            </p>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import BalanceButton from './BalanceButton.vue'
import Spinner from './Spinner.vue'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { useSettingsStore } from '@/stores/useSettingsStore'
import { formatTokenPrice, formatTokenBalance } from '~/utils/formatFunctions'

const showSmallBalances = ref(true)
const hidedBalance = '•••'

const router = useRouter()

const tokenStore = useTokenStore()
const balanceStore = useBalanceStore()
const settingsStore = useSettingsStore()
const { allTokens, isLoadingTokens, tokensError } = storeToRefs(tokenStore)
const { isLoadingBalances, balancesError } = storeToRefs(balanceStore)
const { getBalanceItem } = balanceStore
const { showBalance } = storeToRefs(settingsStore)
const { getTokenIcon } = tokenStore

const isLoading = computed(
  () => isLoadingTokens.value || isLoadingBalances.value
)

const hasError = computed(() => !!tokensError.value || !!balancesError.value)

const errorMessage = computed(
  () => tokensError.value || balancesError.value || 'Unknown error'
)

const filteredAssets = computed(() => {
  if (!allTokens.value) return []

  return allTokens.value
    .map((token) => {
      const balance = getBalanceItem(token.symbol)
      return {
        ...token,
        available: balance ? balance.available : 0,
      }
    })
    .filter((token) => (!showSmallBalances.value ? token.available > 0 : true))
    .sort((a, b) => b.available * b.price - a.available * a.price)
})

// Handlers
const handleTokenClick = (token: Token) => {
  router.push({
    path: '/asset/' + token.id,
  })
}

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

// ✅ FIX: Removed onMounted - parent component (index.vue) handles fetching
// ✅ FIX: Removed watch - it was causing infinite loops
// The parent page fetches data once, this component just displays it

// If you need to ensure data is loaded when this component is used standalone:
// onMounted(async () => {
//   // Only fetch if absolutely no data exists
//   if (!balanceStore.hasBalances && !balanceStore.isLoadingBalances) {
//     await balanceStore.fetchBalances()
//   }
// })
</script>