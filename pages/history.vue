<template>
  <div class="flex flex-col mx-auto items-center justify-center">

    <!-- Search Bar -->
    <section class="flex flex-col items-center w-full mb-4">
      <h2 class="text-base font-bold flex self-start text-[#8b8b8b] py-4">HISTORY</h2>
<!--       
      <div class="flex items-center border-2 w-full bg-transparent rounded-[0.7rem] border-[#464646] transition-all duration-200 focus-within:border-blue-600">
      <UIcon name="iconamoon:search-fill" class="mx-4 text-[1.5rem] text-[#8b8b8b]" />
      <input
        v-model="search"
        type="text"
        placeholder="Search coin"
        class="w-full text-white py-3 outline-none"
      />
      </div> -->
    </section>
    
    <section class="flex flex-col w-full overflow-y-auto">
  <!-- <div
    v-for="coin in filteredCoins"
    :key="coin.symbol"
    class="flex items-center gap-3 px-3 rounded-lg hover:bg-blue-600/20 active:bg-blue-800/20 cursor-pointer transition-colors"
    @click="selectCoin(coin)"
  >
    <img :src="coin.icon" alt="" class="w-10 h-10 rounded-full" />

    <div class="flex flex-1 justify-between items-center border-b border-[#313131] py-4">
      <div>
        <p class="font-semibold">{{ coin.symbol }}</p>
        <p class="text-gray-400 text-xs">{{ coin.name }}</p>
      </div>
      <svg
        class="w-5 h-5 text-gray-500"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </div>
  </div> -->
  <UButton class="flex bg-transparent hover:bg-blue-600/20 active:bg-blue-800/20 items-center justify-center gap-3 mb-2 px-0 rounded-lg cursor-pointer transition-colors">
        <span
          class="w-12 h-12 flex items-center justify-center rounded-full bg-blue-600">
          <UIcon name="bitcoin-icons:send-filled" class="text-white text-[1.8rem]" />
        </span>
        <div class="flex flex-1 items-center justify-between py-2">
          <div class="flex flex-col items-start space-y-1">
            <h1 class="font-bold text-white">Payout</h1>
            <h1 class="text-[0.9rem] text-gray-400">Date</h1>
          </div>
          <div class="text-right space-y-1">
            <h1 class="font-semibold text-white">-0.000000005 BNB</h1>
            <h1 class="text-sm text-gray-400">$0.0078</h1>
          </div>
        </div>
  </UButton>
    <UButton class="flex bg-transparent hover:bg-blue-600/20 active:bg-blue-800/20 items-center justify-center gap-3 py-0 px-0 rounded-lg cursor-pointer transition-colors">
        <span
          class="w-12 h-12 flex items-center justify-center rounded-full bg-blue-600">
          <UIcon name="bitcoin-icons:receive-filled" class="text-white text-[1.8rem]" />
        </span>
        <div class="flex flex-1 items-center justify-between py-2">
          <div class="flex flex-col items-start space-y-1">
            <h1 class="font-bold text-white">Check</h1>
            <h1 class="text-[0.9rem] text-gray-400">Date</h1>
          </div>
          <div class="text-right space-y-1">
            <h1 class="font-semibold text-white">+0.001 BNB</h1>
            <h1 class="text-sm text-gray-400">$0.0078</h1>
          </div>
        </div>
  </UButton>
  
</section>

  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

const search = ref('');
const selectedCoin = ref<{ symbol: string; name: string; icon: string } | null>(null);

const coins = ref([
  { symbol: 'USDT', name: 'Tether', icon: "/icons/btc.png" },
  { symbol: 'TON', name: 'Toncoin', icon: "/icons/btc.png" },
  { symbol: 'SOL', name: 'Solana', icon: "/icons/btc.png" },
  { symbol: 'TRX', name: 'TRON', icon: "/icons/btc.png" },
  { symbol: 'GRAM', name: 'Gram', icon: "/icons/btc.png" },
  { symbol: 'BTC', name: 'Bitcoin', icon: "/icons/btc.png" },
  { symbol: 'ETH', name: 'Ethereum', icon: "/icons/btc.png" },
  { symbol: 'DOGE', name: 'Dogecoin', icon: "/icons/btc.png" },
  { symbol: 'LTC', name: 'Litecoin', icon: "/icons/btc.png" },
  { symbol: 'NOT', name: 'Notcoin', icon: "/icons/btc.png" },
  { symbol: 'TRUMP', name: 'Trump', icon: "/icons/btc.png" },
]);

const filteredCoins = computed(() => {
  if (!search.value) return coins.value;
  return coins.value.filter(
    (c) =>
      c.symbol.toLowerCase().includes(search.value.toLowerCase()) ||
      c.name.toLowerCase().includes(search.value.toLowerCase())
  );
});

function selectCoin(coin: { symbol: string; name: string; icon: string }) {
  selectedCoin.value = coin;
}
</script>

<style scoped>
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-thumb {
  background: #444;
  border-radius: 4px;
}
</style>