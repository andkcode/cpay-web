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
          :src="asset.icon"
          :alt="asset.symbol"
          class="w-10 h-10 mr-3 rounded-full"
          @error="(e) => handleImageError(e, asset)"
        />

        <!-- Info -->
        <div
          class="flex flex-1 items-center justify-between border-b border-[#282828] group-hover:border-blue-700 transition-colors py-3"
        >
          <div>
            <p class="font-semibold text-base">{{ asset.name }}</p>
            <div class="flex flex-row items-center gap-1">
              <span class="text-sm text-[#9b9b9b]">
                ${{ formatPrice(asset.price) }}
              </span>
              <span
                :class="{
                  'text-green-500': asset.changePrice > 0,
                  'text-red-500': asset.changePrice < 0,
                  'text-gray-400': asset.changePrice === 0,
                }"
                class="text-sm"
              >
                {{ formatChangePrice(asset.changePrice) }}%
              </span>
            </div>
          </div>

          <div class="text-right">
            <p class="font-semibold text-base">
              {{ showBalance ? formatBalance(asset.available) : hidedBalance }}
              {{ showBalance ? asset.symbol : '' }}
            </p>
            <p class="text-sm text-[#9b9b9b]">
              {{
                showBalance
                  ? '$' + formatAmount(asset.available * asset.price)
                  : hidedBalance
              }}
            </p>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'

import BalanceButton from './BalanceButton.vue'
import Spinner from './Spinner.vue'

import { useTokenStore, type Token } from '@/stores/useTokenStore'
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceStore } from '@/stores/useBalanceStore'

// Props
const props = defineProps<{ 
  showBalance: boolean 
}>()

// Router
const router = useRouter()

// Stores & APIs
const tokenStore = useTokenStore()
const tokenApi = useTokenApi()
const balanceStore = useBalanceStore()

// Reactive store refs
const { tokens, isLoadingTokens, tokensError } = storeToRefs(tokenStore)
const { isLoadingBalances, balancesError } = storeToRefs(balanceStore)

// Local state
const showSmallBalances = ref(false)
const hidedBalance = '•••'

// Computed
const isLoading = computed(() => 
  isLoadingTokens.value || isLoadingBalances.value
)

const hasError = computed(() => 
  !!tokensError.value || !!balancesError.value
)

const errorMessage = computed(() => 
  tokensError.value || balancesError.value || 'Unknown error'
)

// Asset interface with balance
interface AssetWithBalance extends Token {
  available: number
  icon: string
}

// Filtered and sorted assets
const filteredAssets = computed((): AssetWithBalance[] => {
  if (!tokens.value?.length) return []

  // Map tokens with their balances
  const mapped = tokens.value.map((token) => ({
    ...token,
    available: balanceStore.getAvailableBalance(token.symbol),
    price: token.price || 0,
    icon: token.imageBase64 && token.imageType
      ? `data:${token.imageType};base64,${token.imageBase64}`
      : '/images/default-token.svg',
  }))

  // Filter by balance threshold
  let result = mapped
  if (showSmallBalances.value) {
    result = result.filter((t) => t.available * t.price >= 1)
  }

  // Sort by total value (descending)
  return result.sort((a, b) => 
    (b.available * b.price) - (a.available * a.price)
  )
})

// Formatting helpers
function formatAmount(value: number): string {
  return Number(value.toFixed(2)).toLocaleString('en-US')
}

function formatChangePrice(price: number): string {
  const rounded = Number(price.toFixed(2))
  return rounded > 0 ? `+${rounded}` : rounded.toString()
}

function formatPrice(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatBalance(value: number, maxDecimals = 8): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  })
}

// Handlers
function handleTokenClick(token: Token): void {
  router.push(`/asset/${token.id}`)
}

function handleImageError(event: Event, asset: Token): void {
  const img = event.target as HTMLImageElement
  img.src = '/images/default-token.svg'
}

async function handleRetry(): Promise<void> {
  try {
    await Promise.all([
      tokenApi.getAllTokens({ force: true }),
      balanceStore.fetchBalances({ force: true }),
    ])
  } catch (error) {
    console.error('Retry failed:', error)
  }
}

// Load data on mount
onMounted(async () => {
  try {
    await Promise.all([
      tokenApi.getAllTokens(),
      balanceStore.fetchBalances(),
    ])
  } catch (error) {
    console.error('Failed to fetch assets:', error)
  }
})

// Auto-refresh balances when tokens change
watch(tokens, async (newTokens) => {
  if (newTokens?.length && !balanceStore.hasBalances) {
    await balanceStore.fetchBalances()
  }
}, { deep: true })
</script>
