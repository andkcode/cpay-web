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
        <!-- Left: Icon (no border) -->
        <img :src="asset.icon" alt="icon" class="w-10 h-10 mr-4" />

        <!-- Right: Everything else WITH border -->
        <div class="flex flex-1 items-center justify-between border-b border-[#313131] py-2">
          <div>
            <p class="font-semibold">{{ asset.name }}</p>
            <div class="flex flex-row gap-2">
              <p class="text-sm text-gray-300">${{ asset.price }}</p>
              <p class="text-sm text-green-600">+1.24%</p>
              <p class="text-sm text-red-600">-1.24%</p>
            </div>
          </div>
          <div class="text-right">
            <p class="font-semibold">{{ showBalance ? asset.balanceCurrency : hidedBalance }} {{ showBalance ? asset.symbol : '' }}</p>
            <p class="text-sm text-gray-300">{{ showBalance ? '$' : ''}} {{ showBalance ? props.balance : hidedBalance }}</p>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<script lang="ts" setup>
import { ref, computed } from "vue"
import BalanceButton from "./BalanceButton.vue"

const showSmallBalances = ref(false)

interface CryptoAsset {
  name: string
  price: number
  symbol: string
  balanceCurrency: number
  icon: string
}

const props = defineProps<{ showBalance: boolean, hidedBalance: string, balance?: bigint }>()

// Example data
const assets: CryptoAsset[] = [
  { name: "Bitcoin", price: 110.50312, balanceCurrency: 0.523, symbol: "BTC", icon: "/icons/btc.png" },
  { name: "Ethereum", price: 12312, balanceCurrency: 2.1, symbol: "ETH", icon: "/icons/eth.png" },
  { name: "Tether", price: 12312, balanceCurrency: 1200, symbol: "USDT", icon: "/icons/usdt.png" },
]

const filteredAssets = computed(() => {
  return showSmallBalances.value
    ? assets.filter(asset => Number(props.balance) > 10)
    : assets
})
</script>
