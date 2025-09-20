<template>
    <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">

      <section class="flex flex-col items-center w-full mb-2">
        <h2 class="text-base font-semibold flex self-start text-[#9b9b9b]">CHOOSE NETWORK</h2>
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
          class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors group"
          @click="selectChain(chain)"
        >
          <!-- Add chain icon -->
          <img 
            :src="chain.imageDataUrl || '/images/default-chain.png'" 
            :alt="chain.name"
            class="w-10 h-10 rounded-full"
          />

          <div class="flex flex-1 justify-between items-center border-b border-[#313131] py-3 group">
            <div>
              <p class="font-semibold">{{ chain.fullName }}</p>
              <p class="text-gray-400 text-[0.8rem]">{{ chain.name }}</p>
            </div>
            <div class="flex flex-col items-end group-hover:bg-blue-600 rounded-full duration-200 transition-colors group-active:bg-blue-800">
            <UIcon name="iconamoon:arrow-right-2" class="text-gray-400 text-[1.3rem] py-2 px-2 rounded-full duration-200 group-hover:text-white group-active:text-white" />
            </div>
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