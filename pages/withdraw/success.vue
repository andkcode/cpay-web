<template>
  <section
    class="flex flex-col items-center justify-between w-full h-screen overflow-hidden fixed inset-0"
  >
    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full h-full"
    >
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="errorMessage" class="flex flex-col items-center justify-center w-full h-full">
      <div class="text-red-500 text-center py-4 px-6">
        <UIcon name="heroicons:exclamation-circle" class="w-16 h-16 mx-auto mb-4" />
        <p class="text-lg">{{ errorMessage }}</p>
        <button
          @click="goToHome"
          class="mt-6 px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors"
        >
          {{ $t('goHome') }}
        </button>
      </div>
    </div>

    <!-- Success Content -->
    <div
      v-else
      class="flex-1 flex flex-col items-center justify-center space-y-6 px-4"
    >
      <!-- Success Icon -->
      <div
        class="w-17 h-17 border-green-600 border-4 rounded-full flex items-center justify-center animate-success"
        @animationend="playSuccessSound"
      >
        <UIcon name="ph:check-bold" class="text-green-600 text-4xl" />
      </div>

      <!-- Withdrawal Info -->
      <div class="flex flex-col items-center justify-center mt-2">
        <div class="flex items-center space-x-2 mb-1">
          <img
            :src="getTokenIcon(token.symbol)"
            :alt="token.symbol"
            class="w-8 h-8 rounded-full"
            @error="handleImageError"
          />
          <span class="text-white text-3xl font-semibold">
            {{ withdrawAmount }}
            {{ token.symbol }}
          </span>
        </div>

        <div class="flex items-center justify-center mb-4">
          <span class="text-[#9b9b9b] text-sm">
            ${{ withdrawAmount * token.price }}
          </span>
        </div>

        <p class="text-center text-sm text-white max-w-[18rem]">
          {{ $t('coinsVia') }} {{ chain.name }} {{ $t('willBeSendTo') }}
          <span class="text-blue-500 break-all">
            {{ toAddress }}
          </span>
          {{ $t('shortly') }}
        </p>

        <!-- Transaction Hash (if available) -->
        <div v-if="transactionHash" class="mt-6 w-full max-w-sm">
          <div class="bg-gray-900/50 border border-gray-800 rounded-lg p-4">
            <p class="text-xs text-gray-400 mb-2">{{ $t('transactionHash') }}</p>
            <div class="flex items-center justify-between space-x-2">
              <span class="text-sm text-blue-400 font-mono break-all">
                {{ formatTxHash(transactionHash) }}
              </span>
              <button
                @click="copyTxHash"
                class="flex-shrink-0 p-2 hover:bg-gray-800 rounded transition-colors"
              >
                <UIcon
                  :name="copied ? 'heroicons:check' : 'heroicons:clipboard'"
                  class="w-4 h-4"
                  :class="copied ? 'text-green-500' : 'text-gray-400'"
                />
              </button>
            </div>
          </div>
        </div>

        <!-- Withdrawal ID -->
        <div v-if="withdrawId" class="mt-4">
          <p class="text-xs text-gray-500">
            {{ $t('withdrawalId') }}: <span class="font-mono">{{ withdrawId }}</span>
          </p>
        </div>
      </div>
    </div>

    <!-- Done Button -->
    <button
      v-if="!isLoading && !errorMessage"
      @click="goToHome"
      class="w-[calc(100%-2rem)] cursor-pointer mb-2 rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
    >
      {{ $t('openWallet') }}
    </button>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTokenStore } from '@/stores/useTokenStore'
import Spinner from '@/components/Spinner.vue'
// ===========================
// SETUP & INITIALIZATION
// ===========================

const route = useRoute()
const router = useRouter()

const chain = computed(() => {
  const key = String(route.params.chain || route.query.chain || '')
  return tokenStore.chainMap[key]
})

const token = computed(() => {
  const symbol = String(route.params.token || route.query.token || '')
  return tokenStore.getTokenBySymbol(symbol)
})

const toAddress = computed(() => {
  return String(route.query.toAddress || '')
})

const withdrawAmount = computed(() => {
  return Number(route.query.amount || '')
})

const transactionHash = computed(() => {
  return String(route.query.transactionHash || '')
})

const withdrawId = computed(() => {
  return String(route.query.id || '')
})

// API & Store
const tokenStore = useTokenStore()
const { getTokenIcon } = tokenStore

// ===========================
// LOCAL STATE
// ===========================

const errorMessage = ref('')
const initialLoadComplete = ref(false)
const copied = ref(false)

// Audio
const successSound = ref<HTMLAudioElement | null>(null)

// ===========================
// COMPUTED PROPERTIES
// ===========================

const isLoading = computed(() => 
  !initialLoadComplete.value
)

// ===========================
// METHODS
// ===========================

const formatTxHash = (hash?: string): string => {
  if (!hash) return ''
  if (hash.length <= 10) return hash
  return `${hash.slice(0, 6)}...${hash.slice(-4)}`
}


/**
 * Copy transaction hash to clipboard
 */
const copyTxHash = async () => {
  try {
    // Try copying to clipboard
    await navigator.clipboard.writeText(transactionHash.value)

    // Optional haptic feedback (mobile-friendly)
    if (navigator.vibrate) navigator.vibrate(80)

    // Show success icon
    copy.value = true

    // Revert icon after 1 second
    setTimeout(() => {
      copy.value = false
    }, 1000)

  } catch (err) {
    console.error('Failed to copy:', err)
    // Fallback for older browsers or denied permissions
    const textarea = document.createElement('textarea')
    textarea.value = toAddress.value
    document.body.appendChild(textarea)
    textarea.select()
    try {
      document.execCommand('copy')
      copy.value = true
      setTimeout(() => {
        copy.value = false
      }, 1000)
    } catch (fallbackError) {
      console.error('Fallback copy failed:', fallbackError)
    } finally {
      document.body.removeChild(textarea)
    }
  }
}

/**
 * Navigate to home/wallet page
 */
const goToHome = () => {
  router.push('/')
}

/**
 * Play success sound
 */
const playSuccessSound = () => {
  if (!successSound.value) return
  
  successSound.value.currentTime = 0
  successSound.value.play().catch((err) => {
    console.warn('Autoplay blocked:', err)
    // Fallback: play on next user interaction
    document.addEventListener('click', () => {
      if (successSound.value) {
        successSound.value.play()
      }
    }, { once: true })
  })
}

// ===========================
// LIFECYCLE HOOKS
// ===========================

// Cleanup
onUnmounted(() => {
  if (successSound.value) {
    successSound.value.pause()
    successSound.value = null
  }
})
</script>

<style scoped>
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