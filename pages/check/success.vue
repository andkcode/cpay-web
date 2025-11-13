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
    <div 
      v-else-if="errorMessage" 
      class="flex flex-col items-center justify-center w-full h-full px-6"
    >
      <div class="text-center">
        <UIcon name="heroicons:exclamation-circle" class="w-16 h-16 mx-auto mb-4 text-red-500" />
        <p class="text-lg text-red-500 mb-2">{{ $t('errorOccurred') }}</p>
        <p class="text-sm text-[#9b9b9b] mb-6">{{ errorMessage }}</p>
        <button
          @click="goToHome"
          class="px-6 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg text-white font-semibold transition-colors"
        >
          {{ $t('goHome') }}
        </button>
      </div>
    </div>

    <!-- Success Content -->
    <div
      v-else
      class="flex-1 flex flex-col items-center justify-center w-full px-4 pb-20"
    >
      <!-- Success Icon with Animation -->
      <div
        class="w-20 h-20 border-green-600 border-4 rounded-full flex items-center justify-center animate-success mb-6"
        @animationend="playSuccessSound"
      >
        <UIcon name="ph:check-bold" class="text-green-600 text-4xl" />
      </div>

      <!-- Success Title -->
      <h2 class="text-2xl font-bold text-white mb-2">
        {{ $t('checkCreated') }}
      </h2>
      <p class="text-sm text-[#9b9b9b] text-center mb-8 max-w-xs">
        {{ $t('checkReadyToShare') }}
      </p>

      <!-- Check Details Card -->
      <div class="w-full max-w-sm space-y-3">
        <!-- Amount Section -->
        <div class="flex items-center space-x-3 relative">
          <img
            :src="getTokenIcon(checkData.token)"
            :alt="checkData.token"
            class="w-11 h-11 rounded-full flex-shrink-0"
          />
          <div class="flex-1">
            <p class="text-sm text-[#9b9b9b]">{{ $t('checkAmount') }}</p>
            <p class="font-semibold text-white">
              {{ checkData.amount }} {{ checkData.token }}
            </p>
            <p class="text-xs text-[#9b9b9b]">
              ${{ (checkData.amount * getTokenPrice(checkData.token)).toFixed(2) }}
            </p>
          </div>
          
        </div>

        <!-- Check ID Section -->
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full flex-shrink-0">
            <UIcon name="heroicons:hashtag" class="text-white text-xl" />
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm text-[#9b9b9b]">{{ $t('checkId') }}</p>
            <div class="flex items-center space-x-2">
              <p class="font-semibold py-0.5 text-white text-sm truncate">
                {{ formatCheckId(checkData.publicId) }}
              </p>
            <Transition name="fade-scale" mode="out-in">
              <UIcon
                :key="copiedId"
                :name="copiedId ? 'fluent-mdl2:accept-medium' : 'ci:copy'"
                class="w-5 h-5 cursor-pointer rounded-sm text-[#9b9b9b] p-1 duration-300"
                :class="copiedId ? 'bg-blue-600 text-white' : 'hover:bg-blue-600'"
                @click="copyCheckId"
              />
            </Transition>
            </div>
          </div>
        </div>

        <!-- Status Section -->
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 flex items-center justify-center bg-yellow-600 rounded-full flex-shrink-0">
            <UIcon name="heroicons:check-circle" class="text-white text-xl" />
          </div>
          <div class="flex-1">
            <p class="text-sm text-[#9b9b9b]">{{ $t('statusText') }}</p>
            <p class="font-semibold text-white capitalize">
              {{ $t('status.' + checkData.statusCheck.replace('STATUS.', '').toLowerCase()) }}
            </p>
          </div>
        </div>

        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full flex-shrink-0">
          <img
            class="rounded-full w-full h-full object-cover"
            :src="avatar"
            alt="User avatar"
            loading="lazy"
          />
          </div>
          <div class="flex-1">
            <p class="text-sm text-[#9b9b9b]">{{ $t('checkCreator') }}</p>
            <p class="font-semibold text-white">
              @{{ telegramUsername }}
            </p>
          </div>
        </div>

        <!-- Created Date Section -->
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full flex-shrink-0">
            <UIcon name="heroicons:calendar" class="text-white text-xl" />
          </div>
          <div class="flex-1">
            <p class="text-sm text-[#9b9b9b]">{{ $t('createdAt') }}</p>
            <p class="font-semibold text-white">
              {{ formatDate(checkData.createdAt) }}
            </p>
          </div>
        </div>

        <!-- Expiration Section -->
        <div class="flex items-center space-x-3">
          <div class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full flex-shrink-0">
            <UIcon name="mingcute:time-line" class="text-white text-xl" />
          </div>
          <div class="flex-1">
            <p class="text-sm text-[#9b9b9b]">{{ $t('expiresAt') }}</p>
            <p class="font-semibold text-white">
              {{ formatDate(checkData.expiresAt) }}ㆍ24 Hours
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Action Buttons -->
    <div 
      v-if="!isLoading && !errorMessage" 
      class="w-full items-center justify-center flex flex-col from-black via-black to-transparent pt-6"
    >
    <button
      @click="shareCheck"
      class="w-[calc(100%-2rem)] flex items-center justify-center gap-1 cursor-pointer mb-2 rounded-sm bg-blue-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
    >
      <span>{{ $t('shareCheck') }}</span>
      <UIcon name="material-symbols:share" class="w-4 h-4" />
    </button>
      
      <button
        @click="goToHome"
        class="w-[calc(100%-2rem)] cursor-pointer mb-2 rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
      >
        {{ $t('openWallet') }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTokenStore } from '@/stores/useTokenStore'
import { useAuthStore } from "@/stores/useAuthStore"
import Spinner from '@/components/Spinner.vue'
import defaultAvatar from '@/public/avatar/default-avatar.png'

// ===========================
// SETUP & INITIALIZATION
// ===========================

const route = useRoute()
const router = useRouter()
const tokenStore = useTokenStore()
const authStore = useAuthStore()
const { getTokenIcon } = tokenStore
const { user } = storeToRefs(authStore)

// ===========================
// LOCAL STATE
// ===========================

const errorMessage = ref('')
const initialLoadComplete = ref(false)
const copiedId = ref(false)
const successSound = ref<HTMLAudioElement | null>(null)

// ===========================
// CHECK DATA
// ===========================

const checkData = computed(() => {
  try {
    const data = route.query.checkData
    if (!data) throw new Error('No check data provided')
    
    return JSON.parse(String(data))
  } catch (err) {
    console.error('Failed to parse check data:', err)
    errorMessage.value = 'Invalid check data'
    return null
  }
})

// ===========================
// COMPUTED PROPERTIES
// ===========================

const isLoading = computed(() => !initialLoadComplete.value)

// ===========================
// METHODS
// ===========================

/**
 * Format check ID for display
 */
const formatCheckId = (id: string): string => {
  if (!id) return ''
  if (id.length <= 12) return id
  return `${id.slice(0, 4)}...${id.slice(-3)}`
}

const telegramUsername = computed(() => {
  return user.value?.username || 'Unknown User'
})

const avatar = computed(() => {
  return user.value?.photo_url || defaultAvatar
})

/**
 * Format date for display
 */
const formatDate = (dateString: string): string => {
  if (!dateString) return ''
  
  const date = new Date(dateString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${year}-${month}-${day} ${hours}:${minutes}`
}

/**
 * Get token price from store
 */
const getTokenPrice = (symbol: string): number => {
  const token = tokenStore.getTokenBySymbol(symbol)
  return token?.price || 0
}

/**
 * Copy check ID to clipboard
 */
const copyCheckId = async () => {
  if (!checkData.value?.publicId) return

  try {
    await navigator.clipboard.writeText(checkData.value.publicId)

    if (navigator.vibrate) navigator.vibrate(80)

    copiedId.value = true
    setTimeout(() => {
      copiedId.value = false
    }, 2000)
  } catch (err) {
    console.error('Failed to copy check ID:', err)
    
    // Fallback for older browsers
    const textarea = document.createElement('textarea')
    textarea.value = checkData.value.publicId
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    
    try {
      document.execCommand('copy')
      copiedId.value = true
      setTimeout(() => {
        copiedId.value = false
      }, 2000)
    } catch (fallbackError) {
      console.error('Fallback copy failed:', fallbackError)
    } finally {
      document.body.removeChild(textarea)
    }
  }
}

/**
 * Share check via Telegram or native share
 */
const shareCheck = async () => {
  if (!checkData.value) return

  const shareText = `🎁 Check for ${checkData.value.amount} ${checkData.value.token}
ID: ${checkData.value.publicId}
Claim it before it expires!`

  try {
    // Try native share API first
    if (navigator.share) {
      await navigator.share({
        title: 'Check Created',
        text: shareText,
      })
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(shareText)
      alert('Check details copied to clipboard!')
    }
  } catch (err) {
    console.error('Failed to share:', err)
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
  })
}

// ===========================
// LIFECYCLE HOOKS
// ===========================

onMounted(() => {
  // Validate check data on mount
  if (!checkData.value) {
    errorMessage.value = 'Invalid check data provided'
  }
  
  // Mark initial load as complete
  setTimeout(() => {
    initialLoadComplete.value = true
  }, 100)

  // Initialize success sound
  try {
    successSound.value = new Audio('/sounds/success.mp3')
  } catch (err) {
    console.warn('Failed to load success sound:', err)
  }
})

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

input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

input[type='number'] {
  -moz-appearance: textfield;
}

.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.3s ease;
}

.fade-scale-enter-from {
  opacity: 0;
  transform: scale(0.8);
}

.fade-scale-enter-to {
  opacity: 1;
  transform: scale(1);
}

.fade-scale-leave-from {
  opacity: 1;
  transform: scale(1);
}

.fade-scale-leave-to {
  opacity: 0;
  transform: scale(1.2);
}
</style>