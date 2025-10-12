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

    <!-- Loading State -->
    <div
      v-if="loading"
      class="flex flex-col items-center justify-center w-full my-6"
    >
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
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
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import BalanceButton from './BalanceButton.vue'
import Spinner from './Spinner.vue'
import { useBalanceApi } from '~/composables/useBalanceApi'
import { useTokenApi } from '~/composables/useTokenApi'
import type { Token } from '~/stores/useTokenStore'

const props = defineProps<{ showBalance: boolean }>()

// composables (работают через Pinia store)
const { getAllTokens, tokens } = useTokenApi()
const { getBalances, balances } = useBalanceApi()

const showSmallBalances = ref(false)
const hidedBalance = '•••'
const loading = ref(true)
const router = useRouter()

// загрузка данных при монтировании
onMounted(async () => {
  loading.value = true
  try {
    await Promise.all([getAllTokens(), getBalances()])
  } catch (error) {
    console.error('Failed to fetch assets:', error)
  } finally {
    loading.value = false
  }
})

// utils
function formatAmount(value: number) {
  return Number(value.toFixed(2)).toLocaleString('en-US')
}

const formatChangePrice = (price: number) => {
  const rounded = Number(price.toFixed(2))
  return rounded > 0 ? `+${rounded}` : rounded.toString()
}

function formatPrice(value: number) {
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

// filtered assets
const filteredAssets = computed(() => {
  if (!tokens.value?.length) return []

  const mapped = tokens.value.map((token) => ({
    ...token,
    available: balances.value[token.symbol]?.available ?? 0,
    price: token.price || 0,
    icon:
      token.imageBase64 && token.imageType
        ? `data:${token.imageType};base64,${token.imageBase64}`
        : '/images/default-token.svg',
  }))

  let result = mapped
  if (showSmallBalances.value) {
    result = result.filter((t) => t.available * t.price >= 1)
  }

  return result.sort((a, b) => b.available * b.price - a.available * a.price)
})

function handleTokenClick(token: Token) {
  router.push(`/asset/${token.id}`)
}
</script>
