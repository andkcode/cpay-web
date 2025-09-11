<template>
  <section class="w-full mt-6">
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
        <!-- Left: Icon -->
        <img :src="asset.icon" :alt="asset.symbol" class="w-10 h-10 mr-4"/>


        <!-- Right -->
        <div
          class="flex flex-1 items-center justify-between border-b border-[#313131] py-2"
        >
          <div>
            <p class="font-semibold">{{ asset.symbol }}</p>
            <div class="flex flex-row gap-2">
              <p class="text-sm text-gray-300">${{ asset.available }}</p>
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

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import BalanceButton from './BalanceButton.vue'
import { useBalanceApi } from '~/composables/useBalanceApi'
import { useTokenApi, type Token } from '~/composables/useTokenApi'
import { useAuthApi } from '~/composables/useAuthApi'

const showSmallBalances = ref(false)
const showBalance = ref(true)
const hidedBalance = '•••'

const { issueJwt } = useAuthApi()
const { getBalances } = useBalanceApi()
const { getAllTokens } = useTokenApi()

const balances = ref<Record<string, number>>({})
const tokens = ref<Token[]>([])

onMounted(async () => {
  // 1️⃣ Issue JWT
  await issueJwt()

  // 2️⃣ Fetch balances
  const balanceRes = await getBalances()
  balances.value = balanceRes.data?.available || {}

  // 3️⃣ Fetch tokens
  tokens.value = await getAllTokens()
})

// Merge balances and tokens
interface Asset {
  symbol: string
  available: number
  locked: number
  icon: string
}

const allAssets = computed<Asset[]>(() => {
  return Object.entries(balances.value).map(([symbol, available]) => {
    const token = tokens.value.find(t => t.symbol === symbol)
    return {
      symbol,
      available,
      locked: 0, // Since locked balance is not provided in the data
      icon: token?.imageDataUrl || '' // Get icon from matching token, fallback to empty string
    }
  })
})

// Apply small-balance filter
const filteredAssets = computed(() => {
  return showSmallBalances.value
    ? allAssets.value.filter(asset => asset.available > 1)
    : allAssets.value
})
</script>
