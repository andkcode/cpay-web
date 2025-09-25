<template>
  <section class="w-full">
    <div class="flex flex-row justify-between items-center">
      <h2
        class="text-base font-semibold text-center justify-center items-center text-[#9b9b9b]"
      >
        ASSETS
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
      <span class="text-gray-400">Loading assets...</span>
    </div>

    <!-- Assets List -->
    <ul v-else class="space-y-0 mt-3">
      <li
        v-for="asset in filteredAssets"
        :key="asset.symbol"
        @click="handleTokenClick(asset)"
        class="flex items-center cursor-pointer hover:bg-[#1a1a1a]"
      >
        <!-- Left: Icon -->
        <img
          :src="asset.icon"
          :alt="asset.symbol"
          class="w-10 h-10 mr-3 rounded-full"
        />

        <!-- Right -->
        <div
          class="flex flex-1 items-center justify-between border-b border-[#282828] py-3"
        >
          <div>
            <p class="font-semibold text-base">{{ asset.name }}</p>
            <div class="flex flex-row items-center gap-1">
              <span class="text-sm text-[#9b9b9b]"
                >${{ formatPrice(asset.price) }}</span
              >
              <span
                :class="{
                  'text-green-500': Number(asset.changePrice.toFixed(2)) > 0.0,
                  'text-red-500': Number(asset.changePrice.toFixed(2)) < 0.0,
                  'text-gray-400':
                    Number(formatTwoDigits(asset.changePrice.toFixed(2))) ===
                    0.0,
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
import { ref, computed, defineProps, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import BalanceButton from './BalanceButton.vue'
import Spinner from './Spinner.vue'
import { useTokenApi } from '../composables/useTokenApi'
import { useBalanceApi } from '~/composables/useBalanceApi'

// Add interface for Token type

const props = defineProps<{
  showBalance: boolean
}>()

const { getAllTokens } = useTokenApi()
const { getBalances } = useBalanceApi()

const tokens = ref(null)

const showSmallBalances = ref(false)
const hidedBalance = '•••'
const balances = ref<{ [key: string]: number }>({})
const loading = ref(true)
const router = useRouter()

onMounted(async () => {
  loading.value = true
  try {
    tokens.value = await getAllTokens()
    const balancesResp = await getBalances()
    balances.value = balancesResp.data?.available || {}
  } catch (error) {
    console.error('Failed to fetch assets:', error)
  } finally {
    loading.value = false
  }
})

function formatAmount(value: number) {
  return Number(value.toFixed(2)).toString()
}

const formatChangePrice = (price: number) => {
  const rounded = Number(price.toFixed(2))

  if (rounded > 0) return '+' + rounded.toFixed(2)
  if (rounded < 0) return rounded.toFixed(2) // preserves minus
  return '0.00'
}

function formatPrice(value: number) {
  const str = value.toString()
  const [integer, decimal] = str.split('.')

  const formattedInteger = Number(integer).toLocaleString('en-US')

  if (!decimal || Number(decimal) === 0) return formattedInteger
  if (decimal.length === 1) return formattedInteger + '.' + decimal
  return formattedInteger + '.' + decimal.slice(0, 2)
}

const formatTwoDigits = (num: number) => {
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatBalance(value: number, maxDecimals = 8): string {
  const [integer, decimal] = value.toString().split('.')
  const formattedInteger = Number(integer).toLocaleString('en-US')

  if (!decimal || Number(decimal) === 0) return formattedInteger
  return formattedInteger + '.' + decimal.slice(0, maxDecimals)
}

// Apply small-balance filter
const filteredAssets = computed(() => {
  if (!tokens.value) return []

  // Create a Map to store unique tokens by symbol
  const uniqueTokens = tokens.value.reduce((acc, token) => {
    if (!acc.has(token.symbol)) {
      acc.set(token.symbol, {
        ...token,
        available: balances.value[token.symbol] || 0,
        price: token.price || 0,
        icon: token.imageDataUrl || '',
        changePrice: token.changePrice || 0,
      })
    }
    return acc
  }, new Map())

  // Convert Map back to array
  let filtered = Array.from(uniqueTokens.values())

  if (showSmallBalances.value) {
    filtered = filtered.filter((token) => {
      const valueInUsd = token.available * token.price
      return valueInUsd >= 1
    })
  }

  filtered.sort((a, b) => b.available * b.price - a.available * a.price)

  return filtered
})

const handleTokenClick = (token: Token) => {
  router.push({
    path: '/asset/' + token.id,
  })
}
</script>
