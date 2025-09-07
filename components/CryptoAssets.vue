<template>
  <section class="w-full max-w-2xl mx-auto p-4">
    <div class="flex flex-row justify-between items-center">
      <h2 class="text-base font-bold mb-4 text-gray-300">ASSETS</h2>
      <BalanceButton
        :show="showSmallBalances"
        @toggle="showSmallBalances = !showSmallBalances"
      />
    </div>

    <ul>
      <li
        v-for="asset in filteredAssets"
        :key="asset.symbol"
        class="flex items-center"
      >
        <!-- Left: Icon (placeholder until you hook into price/icon API) -->
        <img
          :src="asset.icon"
          alt="icon"
          class="w-10 h-10 mr-4"
        />

        <!-- Right -->
        <div
          class="flex flex-1 items-center justify-between border-b border-[#313131] py-2"
        >
          <div>
            <p class="font-semibold">{{ asset.symbol }}</p>
            <div class="flex flex-row gap-2">
              <p class="text-sm text-gray-300">Available: {{ asset.available }}</p>
              <p class="text-sm text-gray-300">Locked: {{ asset.locked }}</p>
            </div>
          </div>

          <div class="text-right">
            <p class="font-semibold">
              {{ showBalance ? asset.available : hidedBalance }}
              {{ showBalance ? asset.symbol : "" }}
            </p>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from "vue"
import BalanceButton from "./BalanceButton.vue"
import { useBalanceApi } from "~/composables/useBalanceApi"
import type { BalanceResponse } from "~/types/api"

const showSmallBalances = ref(false)
import { useAuthApi } from '~/composables/useAuthApi'

const { issueJwt } = useAuthApi()
const { getBalances } = useBalanceApi()


onMounted(async () => {

  // 1️⃣ Issue JWT for the Telegram user
  await issueJwt(1329188988)

  // 2️⃣ Fetch balances using JWT
  const res = await getBalances()
  balances.value = await getBalances()
})

const props = defineProps<{
  showBalance: boolean
  hidedBalance: string
}>()

// Raw API data
const balances = ref<BalanceResponse | null>(null)

// Fetch balances from API

// Transform API response into an asset list
interface Asset {
  symbol: string
  available: number
  locked: number
  icon: string
}

const allAssets = computed<Asset[]>(() => {
  if (!balances.value) return []

  // Merge available + locked balances into unified asset list
  const symbols = new Set([
    ...Object.keys(balances.value.available || {}),
    ...Object.keys(balances.value.locked || {}),
  ])

  return Array.from(symbols).map(symbol => ({
    symbol,
    available: Number(balances.value?.available[symbol] ?? 0),
    locked: Number(balances.value?.locked[symbol] ?? 0),
    // placeholder icon — later fetch from CoinGecko or your DB
    icon: `/icons/${symbol.toLowerCase()}.png`,
  }))
})

// Apply small-balance filter
const filteredAssets = computed(() => {
  return showSmallBalances.value
    ? allAssets.value.filter(asset => asset.available > 10)
    : allAssets.value
})
</script>
