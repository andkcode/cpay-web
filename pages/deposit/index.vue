<template>
    <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
      <!-- Search Bar -->
      <section class="flex flex-col items-center w-full mb-2">
        <h2 class="text-base font-semibold flex self-start text-[#9b9b9b] pb-4">DEPOSIT CRYPTOCURRENCY</h2>
        
        <div class="flex items-center border-2 w-full bg-transparent rounded-[0.7rem] border-[#2c2c2c] transition-all duration-200 focus-within:border-blue-600">
          <UIcon name="iconamoon:search-fill" class="mx-4 text-[1.5rem] text-[#9b9b9b]" />
          <input
            v-model="search"
            type="text"
            @focus="isFocused = true"
            @blur="isFocused = false"
            :placeholder="isFocused ? '' : 'Search coin'"
            class="w-full text-white py-3 outline-none"
          />
        </div>
      </section>
  
      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center w-full">
        <Spinner />
        <span class="text-gray-400">Loading coins...</span>
      </div>
  
      <!-- Error State -->
      <div v-else-if="error" class="text-red-500 text-center py-4">{{ error }}</div>
  
      <!-- Coin List -->
      <section v-else class="flex flex-col w-full">
        <div
          v-for="token in filteredTokens"
          :key="token.symbol"
          class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors"
          @click="handleTokenSelect(token)"
        >
        <img :src="token.imageDataUrl" alt="" class="w-10 h-10 rounded-full" />
  
          <div class="flex flex-1 justify-between items-center border-b border-[#313131] py-3 group">
            <div>
              <p class="font-semibold">{{ token.symbol }}</p>
              <p class="text-[#9b9b9b] text-sm">{{ token.name }}</p>
            </div>
            <div class="flex flex-col items-end group-hover:bg-blue-600 rounded-full duration-200 transition-colors group-active:bg-blue-800">
            <UIcon name="iconamoon:arrow-right-2" class="text-gray-400 text-[1.3rem] py-2 px-2 rounded-full duration-200 group-hover:text-white group-active:text-white" />
            </div>
          </div>
        </div>
      </section>
  
      <!-- Deposit Address -->
      <section v-if="false" class="mt-6 w-full p-4 border rounded-lg border-[#313131]">
    <h3 class="text-white font-bold mb-2">Deposit Address for {{ selectedToken.symbol }}</h3>
    
    <div v-if="loading" class="text-gray-400">Loading...</div>
    <div v-else-if="error" class="text-red-500">{{ error }}</div>
    <div v-else class="flex items-center gap-2">
      <input 
        type="text" 
        :value="depositAddress" 
        @click="copyToClipboard" 
        class="flex-1 bg-[#1f1f1f] text-green-400 break-all border-none outline-none hover:text-green-600 cursor-pointer"
      />
    </div>
  </section>
  
    </div>
  </template>
  
  
  <script setup lang="ts">
  import { ref, computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import Spinner from '~/components/Spinner.vue'
  
  const router = useRouter()
  const tokens = ref([])
  const selectedToken = ref(null)
  const depositAddress = ref('')
  const loading = ref(true)
  const error = ref('')
  const search = ref('');
  const isFocused = ref(false);
  
  const { issueSecureJwt } = useAuthApi()
  const { getBalances } = useBalanceApi()
  const { getAllTokens } = useTokenApi()

  declare global {
  interface Window {
    Telegram: any
  }
}
  
  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(depositAddress.value)
      alert('Deposit address copied!')
    } catch (err) {
      console.error('Failed to copy:', err)
      alert('Failed to copy deposit address')
    }
  }
  
  const availableTokens = ref<Token[]>([]);
  const balances = ref(null)
  // Fetch tokens on mount
  onMounted(async () => {
    try {
      await issueSecureJwt()
  
      const balanceRes = await getBalances()
      balances.value = balanceRes.data?.available || {}
  
      const allTokens = await getAllTokens()
      const uniqueTokens = allTokens.reduce((acc, current) => {
        const exists = acc.find(token => token.symbol === current.symbol)
        if (!exists) {
          acc.push(current)
        }
        return acc
      }, [])
      
      tokens.value = uniqueTokens
    } catch (err: any) {
      console.error('Failed to fetch data:', err)
      error.value = err.message || 'Failed to load coins'
    } finally {
      loading.value = false
    }

    if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp

    WebApp.ready()           // mark WebApp as ready
    WebApp.expand()          // optional: expand to full height

    // Show the back button in the Telegram header
    WebApp.BackButton.show()

    // Handle the back button click
    WebApp.BackButton.onClick(() => {
      router.push('/')       // closes the WebView
      // or router.back() if you want in-app navigation
    })
  }

  })
  
  interface Asset {
    symbol: string
    available: number
    locked: number
    icon: string
  }
  
  // Filter tokens by search
const filteredTokens = computed(() => {
  if (!search.value) return tokens.value;
  return tokens.value.filter(
    (t) =>
      t.symbol.toLowerCase().includes(search.value.toLowerCase()) ||
      t.name.toLowerCase().includes(search.value.toLowerCase())
  );
});
  
  
  const selectToken = async (token) => {
    selectedToken.value = token
  }
  
  const handleTokenSelect = (token) => {
    selectedToken.value = token
    router.push({
      path: '/deposit/chain',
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
