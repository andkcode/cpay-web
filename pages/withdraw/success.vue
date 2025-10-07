<template>
  <section
    class="flex flex-col items-center justify-between w-full h-screen overflow-hidden fixed inset-0"
  >
    <!-- Loading State -->
    <div
      v-if="loading"
      class="flex flex-col items-center justify-center w-full h-full"
    >
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="errorMessage" class="text-red-500 text-center py-4">
      {{ errorMessage }}
    </div>

    <!-- Success Content -->
    <div
      v-else
      class="flex-1 flex flex-col items-center justify-center space-y-6"
    >
      <!-- Success Icon -->
      <div
        class="w-17 h-17 border-green-600 border-4 rounded-full flex items-center justify-center animate-success"
        @animationend="playSuccessSound"
      >
        <UIcon name="ph:check-bold" class="text-green-600 text-4xl" />
      </div>

      <!-- Withdrawal Info -->
      <div class="flex flex-col items-center jsutify-center mt-2">
        <div class="flex items-center space-x-2 mb-1">
          <img :src="tokenImage" alt="token" class="w-8 h-8 rounded-full" />
          <span class="text-white text-3xl font-semibold"
            >{{ formatAmount(Number(withdrawal?.amount)) }}
            {{ withdrawal?.token }}</span
          >
        </div>

        <div class="flex items-center justify-center mb-4">
          <span class="text-[#9b9b9b] text-sm">
            ${{ formatAmount(Number(withdrawal?.amount) * tokenPrice) }}</span
          >
        </div>

        <p class="text-center text-sm text-white max-w-[18rem]">
          {{ $t('coinsVia') }} {{ withdrawal?.chain }} {{ $t('willBeSendTo') }}
          <span class="text-blue-500 break-all">{{
            formatTxHash(withdrawal?.destinationAddress)
          }}</span>
          {{ $t('shortly') }}
        </p>
        <!-- 
        <div class="flex justify-between w-full max-w-md text-sm">
          <span class="text-[#9b9b9b]">Transaction</span>
          <a 
            :href="getExplorerUrl(withdrawal?.chain, withdrawal?.txHash)"
            target="_blank"
            rel="noopener noreferrer"
            class="font-semibold text-blue-500 break-all hover:text-blue-400"
          >
            {{ formatTxHash(withdrawal?.txHash) }}
          </a>
        </div>

        <div class="flex justify-between w-full max-w-md text-sm">
          <span class="text-[#9b9b9b]">Date</span>
          <span class="font-semibold">{{ formatDate(withdrawal?.createdAt) }}</span>
        </div> -->
      </div>
    </div>

    <!-- Done Button -->
    <button
      @click="goToHome"
      class="w-[calc(100%-2rem)] cursor-pointer mb-2 rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
    >
      {{ $t('openWallet') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import Spinner from '@/components/Spinner.vue'

interface Withdrawal {
  token: string
  chain: string
  amount: number
  destinationAddress: string
  txHash: string
  createdAt: string
}

const route = useRoute()
const router = useRouter()
const { getAllTokens, getChainsForToken } = useTokenApi()

const withdrawal = ref<Withdrawal | null>(null)
const tokenImage = ref<string>('')
const loading = ref(true)
const tokenPrice = ref(0)
const successSound = new Audio('../sounds/payment.mp3')
const errorMessage = ref('')

function formatAmount(value: number) {
  return Number(value.toFixed(2)).toString()
}

const formatTxHash = (hash?: string) =>
  hash ? `${hash.slice(0, 6)}...${hash.slice(-4)}` : ''
const formatDate = (dateStr?: string) =>
  dateStr ? new Date(dateStr).toLocaleString() : ''
const getExplorerUrl = (chain?: string, txHash?: string) => {
  if (!chain || !txHash) return '#'
  const explorers: Record<string, string> = {
    ARB: 'https://arbiscan.io/tx/',
    BEP20: 'https://bscscan.com/tx/',
    // add more chains if needed
  }
  return `${explorers[chain] || '#'}${txHash}`
}

const goToHome = () => router.push('/')

onMounted(async () => {
  try {
    loading.value = true

    // Get withdrawal object from route query (or state if using router state)
    const queryData = route.query.withdrawalData
    if (!queryData) {
      errorMessage.value = 'Withdrawal data not found'
      return
    }
    withdrawal.value = JSON.parse(queryData as string) as Withdrawal

    // Fetch token info to get image
    const tokens = await getAllTokens()
    const tokenData = tokens.find((t) => t.symbol === withdrawal.value?.token)

    if (tokenData) {
      tokenPrice.value = tokenData.price || 0
      if (tokenData.imageBase64 && tokenData.imageType) {
        tokenImage.value = `data:${tokenData.imageType};base64,${tokenData.imageBase64}`
      } else {
        tokenImage.value = tokenData.imageDataUrl || '/default-token.png'
      }
    } else {
      tokenImage.value = '/default-token.png'
    }

    successSound.currentTime = 0
    successSound.play().catch((err) => {
      // Fallback if browser still blocks
      console.warn('Autoplay blocked, waiting for user interaction', err)
      document.addEventListener('click', () => successSound.play(), {
        once: true,
      })
    })
  } catch (err) {
    console.error(err)
    errorMessage.value = 'Failed to load withdrawal data'
  } finally {
    loading.value = false
  }

  // Setup Telegram WebApp if exists
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.hide()
  }
})
</script>
<style scooped>
/* animations.css */
@keyframes success {
  0% {
    transform: scale(0);
    opacity: 0;
  }
  50% {
    transform: scale(1.2);
    opacity: 1;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.animate-success {
  animation: success 0.6s ease-out forwards;
}
</style>
