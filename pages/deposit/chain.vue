<template>
    <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">

      <section class="flex flex-col items-center w-full mb-4">
        <h2 class="text-base font-bold flex self-start text-[#8b8b8b] pb-4">CHOOSE NETWORK</h2>

        <div class="flex items-center border-2 w-full bg-transparent rounded-[0.7rem] border-[#464646] transition-all duration-200 focus-within:border-blue-600">
          <UIcon name="iconamoon:search-fill" class="mx-4 text-[1.5rem] text-[#8b8b8b]" />
          <input
            v-model="search"
            type="text"
            placeholder="Search network"
            class="w-full text-white py-3 outline-none"
          />
        </div>
      </section>

      <!-- Loading State -->
      <div v-if="loading" class="flex flex-col items-center justify-center w-full">
        <Spinner />
        <span class="text-gray-400">Loading networks...</span>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="text-red-500 text-center py-4">{{ error }}</div>
  
      <!-- Chain List -->
      <section v-else class="flex flex-col w-full overflow-y-auto">
        <div
          v-for="chain in filteredChains"
          :key="chain.id"
          class="flex items-center gap-3 rounded-lg hover:bg-blue-400/20 active:bg-blue-400/20 cursor-pointer transition-colors px-3"
          @click="selectChain(chain)"
        >
          <!-- Add chain icon -->
          <img 
            :src="chain.imageDataUrl || '/images/default-chain.png'" 
            :alt="chain.name"
            class="w-10 h-10 rounded-full"
          />

          <div class="flex flex-1 justify-between items-center border-b border-[#313131] py-3">
            <div>
              <p class="font-semibold">{{ chain.fullName }}</p>
              <p class="text-gray-400 text-[0.8rem]">{{ chain.name }}</p>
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
      </div>
  </template>
  
  <script setup lang="ts">
  import { ref, computed, onMounted } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useWithdrawalApi } from '~/composables/useWithdrawalApi'
  import { useTokenApi } from '~/composables/useTokenApi'
  import Spinner from '~/components/Spinner.vue'

  const route = useRoute()
  const router = useRouter()
  const { getChainsForToken } = useWithdrawalApi()
  
  const token = ref('')
  const chains = ref([])
  const error = ref('')
  const search = ref('')
  const loading = ref(true)

  declare global {
  interface Window {
    Telegram: any
  }
}
  
  onMounted(async () => {
    try {
      const tokenSymbol = route.query.token as string
      if (!tokenSymbol) {
        router.push('/deposit')
        return
      }
    
      token.value = tokenSymbol
      const response = await getChainsForToken(tokenSymbol)
      
      if (response.status === 'success') {
        chains.value = response.data
        console.log(chains.value)
      } else {
        error.value = response.message || 'Failed to fetch chains'
      }
    } catch (err) {
      error.value = 'Failed to load networks'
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
      router.push('/deposit')       // closes the WebView
      // or router.back() if you want in-app navigation
    })
  }
  })
  
  const selectChain = (chain) => {
    router.push({
      path: '/deposit/address',
      query: {
        token: token.value,
        chain: chain.name
      }
    })
  }

  const filteredChains = computed(() =>
  chains.value.filter(chain =>
    chain.name.toLowerCase().includes(search.value.toLowerCase())
  )
)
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