<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">
    <!-- Loading State -->
    <div v-if="loading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-[#9b9b9b]">Loading details...</span>
    </div>

    <!-- Success Content -->
    <section v-else class="w-full rounded-lg flex flex-col space-y-6">
      <!-- Success Icon -->
      <div class="flex justify-center">
        <div class="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center">
          <UIcon name="heroicons:check" class="text-white text-4xl" />
        </div>
      </div>

      <!-- Success Message -->
      <div class="text-center space-y-2">
        <h1 class="text-xl font-bold">Withdrawal Successful!</h1>
        <p class="text-[#9b9b9b]">Your withdrawal request has been processed</p>
      </div>

      <!-- Transaction Details -->
      <div class="space-y-4 bg-[#1a1a1a] p-4 rounded-lg">
        <!-- Amount -->
        <div class="flex justify-between items-center">
          <span class="text-[#9b9b9b]">Amount</span>
          <span class="font-semibold">{{ withdrawal?.amount }} {{ withdrawal?.token }}</span>
        </div>

        <!-- Network -->
        <div class="flex justify-between items-center">
          <span class="text-[#9b9b9b]">Network</span>
          <span class="font-semibold">{{ withdrawal?.chain }}</span>
        </div>

        <!-- Address -->
        <div class="flex justify-between items-center">
          <span class="text-[#9b9b9b]">To</span>
          <span class="font-semibold text-sm text-blue-500 break-all">
            {{ withdrawal?.destinationAddress }}
          </span>
        </div>

        <!-- Transaction Hash -->
        <div class="flex justify-between items-center">
          <span class="text-[#9b9b9b]">Transaction</span>
          <a 
            :href="getExplorerUrl(withdrawal?.chain, withdrawal?.txHash)" 
            target="_blank" 
            rel="noopener noreferrer"
            class="font-semibold text-sm text-blue-500 break-all hover:text-blue-400"
          >
            {{ formatTxHash(withdrawal?.txHash) }}
          </a>
        </div>

        <!-- Date -->
        <div class="flex justify-between items-center">
          <span class="text-[#9b9b9b]">Date</span>
          <span class="font-semibold">{{ formatDate(withdrawal?.createdAt) }}</span>
        </div>
      </div>
    </section>

    <!-- Done Button -->
    <button
      @click="goToHome"
      class="bottom-2 w-[calc(100%-2rem)] fixed rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
    >
      Done
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Spinner from '~/components/Spinner.vue'

interface Withdrawal {
  id: number
  telegramId: number
  token: string
  chain: string
  amount: number
  destinationAddress: string
  status: string
  createdAt: string
  txHash: string
}

const route = useRoute()
const router = useRouter()
const loading = ref(true)
const withdrawal = ref<Withdrawal | null>(null)

const formatTxHash = (hash?: string) => {
  if (!hash) return ''
  return `${hash.slice(0, 6)}...${hash.slice(-4)}`
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleString()
}

const getExplorerUrl = (chain?: string, txHash?: string) => {
  if (!chain || !txHash) return '#'
  
  const explorers: Record<string, string> = {
    'ARB': 'https://arbiscan.io/tx/',
    'BEP20': 'https://bscscan.com/tx/',
    // Add more chains as needed
  }
  
  return `${explorers[chain] || '#'}${txHash}`
}

const goToHome = () => {
  router.push('/')
}

onMounted(() => {
  // Get withdrawal data from route state
  const withdrawalData = route.query.withdrawalData
  if (withdrawalData) {
    withdrawal.value = JSON.parse(withdrawalData as string)
  }
  loading.value = false

  // Setup Telegram WebApp
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.hide()
  }
})
</script>
