<template>
    <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
      <!-- Search Bar -->
      <section class="flex flex-col items-center w-full mb-4">
        <h2 class="text-base font-bold flex self-start text-[#8b8b8b] pb-4">DEPOSIT CRYPTOCURRENCY</h2>
        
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
  
      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center w-full">
        <Spinner />
        <span class="text-gray-400">Loading coins...</span>
      </div>
  
      <!-- Error State -->
      <div v-else-if="error" class="text-red-500 text-center py-4">{{ error }}</div>
  
      <!-- Coin List -->
      <section v-else class="flex flex-col w-full overflow-y-auto">
        <div
          v-for="token in filteredTokens"
          :key="token.symbol"
          class="flex items-center gap-3 rounded-lg hover:bg-blue-600/20 active:bg-blue-800/20 cursor-pointer transition-colors px-3"
          @click="handleTokenSelect(token)"
        >
        <img :src="token.imageDataUrl" alt="" class="w-10 h-10 rounded-full" />
  
          <div class="flex flex-1 justify-between items-center border-b border-[#313131] py-3">
            <div>
              <p class="font-semibold">{{ token.symbol }}</p>
              <p class="text-gray-400 text-[0.8rem]">{{ token.name }}</p>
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
        </div>
      </section>
  
      <!-- Deposit Address -->
      <section v-if="false" class="mt-6 w-full p-4 border rounded-lg border-gray-700 bg-[#1f1f1f]">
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
