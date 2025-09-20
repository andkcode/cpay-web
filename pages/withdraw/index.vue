<template>
    <div class="flex flex-col items-center justify-center w-full mt-4">

      <!-- Search Bar -->
      <section class="flex flex-col items-center w-full mb-4">
        <h2 class="text-base font-bold flex self-start text-[#8b8b8b] pb-4">WITHDRAW CURRENCY</h2>
        
        <div class="flex items-center border-2 w-full bg-transparent rounded-[0.7rem] border-[#464646] transition-all duration-200 focus-within:border-blue-600">
          <UIcon name="iconamoon:search-fill" class="mx-4 text-[1.5rem] text-[#8b8b8b]" />
          <input
            v-model="search"
            type="text"
            placeholder="Search coin"
            class="w-full text-white py-3 outline-none"
          />
        </div>
      </section>
  
      <!-- Coin List -->
      <section class="flex flex-col w-full overflow-y-auto">
        <div
          v-for="token in filteredAssets"
          :key="token.symbol"
          class="flex items-center gap-3 rounded-lg hover:bg-blue-600/20 active:bg-blue-800/20 cursor-pointer transition-colors px-3"
          @click="selectToken(token)"
        >
          <img :src="token.imageDataUrl" alt="token" class="w-10 h-10 rounded-full" />
  
          <div class="flex flex-1 justify-between items-center border-b border-[#313131] py-3">
            <div class="flex flex-col">
              <p class="font-semibold">{{ token.symbol }}</p>
              <p class="text-gray-400 text-sm">{{ token.name }}</p>
            </div>
            <div class="flex flex-col items-end">
              <p class="font-semibold">{{ balances?.[token.symbol] || 0 }} {{ token.symbol }}</p>
              <p class="text-gray-400 text-sm">${{ formatTwoDigits((balances?.[token.symbol] || 0) * token.price) }}</p>
            </div>
          </div>
        </div>
      </section>
  
      <!-- Withdrawal Form -->
      <section v-if="selectedToken" class="mt-6 w-full p-4 border rounded-lg border-gray-700 bg-[#1f1f1f] flex flex-col gap-2">
        <h3 class="text-white font-bold mb-2">Withdraw {{ selectedToken.symbol }}</h3>
  
        <label class="text-gray-400">Select Chain</label>
        <select v-model="selectedChain" class="w-full p-2 rounded border border-gray-600 bg-black text-white">
          <option v-for="chain in chainsForToken" :key="chain.name" :value="chain.name">
            {{ chain.name }}
          </option>
        </select>
  
        <input
          v-model="withdrawAmount"
          type="text"
          placeholder="Amount to withdraw"
          class="w-full p-2 rounded border border-gray-600 bg-black text-white"
        />
  
        <input
          v-model="toAddress"
          type="text"
          placeholder="Destination address"
          class="w-full p-2 rounded border border-gray-600 bg-black text-white"
        />
  
        <button
          @click="submitWithdrawal"
          class="w-full mt-2 p-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-bold"
          :disabled="!selectedToken || !selectedChain || !withdrawAmount || !toAddress"
        >
          Withdraw
        </button>
  
        <p v-if="errorMessage" class="text-red-500 mt-2">{{ errorMessage }}</p>
        <p v-if="successMessage" class="text-green-500 mt-2">{{ successMessage }}</p>
      </section>
  
    </div>
  </template>
  
  <script setup lang="ts">
  import { ref, computed, onMounted, watch } from 'vue';
  import { useWithdrawalApi } from '~/composables/useWithdrawalApi';
  import type { Token } from '~/composables/useTokenApi'
  import { useRouter } from 'vue-router';
  
  const router = useRouter();
  const search = ref('');
  const selectedToken = ref<Token | null>(null);
  const selectedChain = ref<string | null>(null);
  const withdrawAmount = ref('');
  const toAddress = ref('');
  const chainsForToken = ref<any[]>([]);
  const errorMessage = ref('');
  const successMessage = ref('');
  
  const availableTokens = ref<Token[]>([]);
  
  const { createWithdrawal } = useWithdrawalApi();
  const { getAllTokens } = useTokenApi()
  const { issueSecureJwt } = useAuthApi()
  const { getBalances } = useBalanceApi()
  const balances = ref(null)
  const tokens = ref<Token[]>([])

  declare global {
  interface Window {
    Telegram: any
  }
}

onMounted(async () => {
  try {
    await issueSecureJwt()

    const balanceRes = await getBalances()
    balances.value = balanceRes.data?.available || {}

    const allTokens = await getAllTokens()
    tokens.value = allTokens || []  // no need for manual deduplication
  } catch (error) {
    console.error('Failed to fetch data:', error)
  }

    if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp

    WebApp.ready()           // mark WebApp as ready
    WebApp.expand()          // optional: expand to full height

    // Show the back button in the Telegram header
    WebApp.BackButton.show()

    // Handle the back button click
    WebApp.BackButton.onClick(() => {
      router.push('/') 
    })
  }

})

const filteredAssets = computed(() => {
  if (!tokens.value) return []

  // Deduplicate by symbol, merge balances + metadata
  const uniqueTokens = tokens.value.reduce((acc, token) => {
    if (!acc.has(token.symbol)) {
      acc.set(token.symbol, {
        ...token,
        available: balances.value[token.symbol] || 0,
        price: token.price || 0,
        icon: token.imageDataUrl || '',
        changePrice: token.changePrice || 0
      })
    }
    return acc
  }, new Map())

  let filtered = Array.from(uniqueTokens.values())

  if(search.value) {
    const query = search.value.toLowerCase()
    filtered = filtered.filter(
      t => t.symbol.toLowerCase().includes(query) || t.name.toLowerCase().includes(query)
    )
  }

  filtered.sort((a, b) => (b.available * b.price) - (a.available * a.price))

  return filtered
})

  const formatTwoDigits = (num: number) => {
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}
  
  interface Asset {
    symbol: string
    available: number
    locked: number
    icon: string
  }
  
  // Filter tokens by search
  // const filteredTokens = computed(() => {
  //   if (!search.value) return availableTokens.value;
  //   return availableTokens.value.filter(
  //     (t) =>
  //       t.symbol.toLowerCase().includes(search.value.toLowerCase()) ||
  //       t.name.toLowerCase().includes(search.value.toLowerCase())
  //   );
  // });
  
  // Select token and navigate to chain selection
  async function selectToken(token: Token) {
    router.push({
      path: '/withdraw/chain',
      query: { token: token.symbol }
    })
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
  