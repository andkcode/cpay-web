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
        {{ checkData.type === 'create' ? $t('checkCreated') : $t('checkActivated') }}
      </h2>
      <p class="text-sm text-[#9b9b9b] text-center mb-8 max-w-xs">
        {{ checkData.type === 'create' ? $t('checkReadyToShare') : $t('checkHasBeenActivatedSuccessfully') }}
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
        <div class="flex items-center space-x-3" v-if="checkData.type === 'create'">
          <div class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full flex-shrink-0">
            <UIcon name="mingcute:hashtag-line" class="text-white w-6 h-6" />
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
        <div class="flex items-center space-x-3" v-if="checkData.type === 'create'">
          <div class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full flex-shrink-0">
            <UIcon name="heroicons:check-circle" class="text-white w-6 h-6" />
          </div>
          <div class="flex-1">
            <p class="text-sm text-[#9b9b9b]">{{ $t('statusText') }}</p>
            <p class="font-semibold text-white uppercase">
              {{ $t('status.' + checkData.statusCheck.replace('STATUS.', '').toLowerCase()) }}
            </p>
          </div>
        </div>

        <!-- Creator Section -->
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
              @{{ checkData.creatorTelegramUsername }}
            </p>
          </div>
        </div>

        <!-- Note Section -->
        <div class="flex items-start space-x-3" v-if="checkData.type === 'create' && checkData.note || checkData.type === 'activate' && checkData.note">
          <div class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full flex-shrink-0">
            <UIcon name="streamline-plump:description-remix" class="text-white w-6 h-6" />
          </div>
          <div class="flex-1">
            <p class="text-sm text-[#9b9b9b]">{{ $t('note') }}</p>
            <p class="font-semibold text-white flex flex-col items-start max-w-[62rem] break-all whitespace-pre-wrap">
              {{ checkData.note }}
            </p>
          </div>
        </div>

        <!-- Created Date Section -->
        <div class="flex items-center space-x-3" v-if="checkData.type === 'create'">
          <div class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full flex-shrink-0">
            <UIcon name="heroicons:calendar" class="text-white w-6 h-6" />
          </div>
          <div class="flex-1">
            <p class="text-sm text-[#9b9b9b]">{{ $t('createdAt') }}</p>
            <p class="font-semibold text-white">
              {{ formatDate(checkData.createdAt) }}
            </p>
          </div>
        </div>

        <!-- Expiration Section -->
        <div class="flex items-center space-x-3" v-if="checkData.type === 'create'">
          <div class="w-10 h-10 flex items-center justify-center bg-yellow-600 rounded-full flex-shrink-0">
            <UIcon name="pajamas:expire" class="text-white w-6 h-6" />
          </div>
          <div class="flex-1">
            <p class="text-sm text-[#9b9b9b]">{{ $t('expiresAt') }}</p>
            <p class="font-semibold text-white">
              {{ formatDate(checkData.expiresAt) }}ㆍ{{ timeRemaining }}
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
        v-if="checkData.type === 'create'"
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

const now = ref(Date.now())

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

// Get current language
const langCookie = useCookie('i18n_redirected')
const currentLang = langCookie.value || 'en'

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

console.log(checkData.value)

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

const timeRemaining = computed(() => {
  if (!checkData.value?.expiresAt) return null
  
  const expiryTime = new Date(checkData.value.expiresAt).getTime()
  const currentTime = now.value
  const diff = expiryTime - currentTime
  
  if (diff <= 0) return 'Expired'
  
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`
  } else if (minutes > 0) {
    return `${minutes}m`
  } else {
    const seconds = Math.floor((diff % (1000 * 60)) / 1000)
    return `${seconds}s`
  }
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

// Multilingual messages for sharing
const shareMessages: Record<string, (amount: string, token: string, checkId: string, username: string, note: string, activationLink: string) => string> = {
  en: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 Amount: **${amount} ${token}**\n💎 Check ID: \`${checkId}\`\n👤 From: @${username}${note ? `\n📝 Note: ${note}` : ''}\n\n⏰ Claim it before it expires!\n\n🔗 ${activationLink}`,

  es: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 Cantidad: **${amount} ${token}**\n💎 ID del cheque: \`${checkId}\`\n👤 De: @${username}${note ? `\n📝 Nota: ${note}` : ''}\n\n⏰ ¡Reclámalo antes de que caduque!\n\n🔗 ${activationLink}`,

  pr: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 Quantia: **${amount} ${token}**\n💎 ID do cheque: \`${checkId}\`\n👤 De: @${username}${note ? `\n📝 Nota: ${note}` : ''}\n\n⏰ Reivindique antes que expire!\n\n🔗 ${activationLink}`,

  ru: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 Сумма: **${amount} ${token}**\n💎 ID чека: \`${checkId}\`\n👤 От: @${username}${note ? `\n📝 Примечание: ${note}` : ''}\n\n⏰ Получите его до истечения срока!\n\n🔗 ${activationLink}`,

  ar: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 المبلغ: **${amount} ${token}**\n💎 معرف الشيك: \`${checkId}\`\n👤 من: @${username}${note ? `\n📝 ملاحظة: ${note}` : ''}\n\n⏰ اطلبه قبل انتهاء صلاحيته!\n\n🔗 ${activationLink}`,

  zh: (amount, token, checkId, username, note, activationLink) =>
    `\n💸 金额: **${amount} ${token}**\n💎 支票ID: \`${checkId}\`\n👤 来自: @${username}${note ? `\n📝 备注: ${note}` : ''}\n\n⏰在过期前领取!\n\n🔗 ${activationLink}`,
}

/**
 * Share check via Telegram - matches deposit page implementation
 */
const shareCheck = () => {
  if (!checkData.value) return

  const botUsername = 'wal_loc_bot'

  const activationLink = `https://t.me/${botUsername}?start=check_${checkData.value.publicId}`

  const makeMessage = shareMessages[currentLang] || shareMessages.en
  const message = makeMessage(
    checkData.value.amount,
    checkData.value.token,
    checkData.value.publicId,
    telegramUsername.value,
    checkData.value.note,
    activationLink
  )
  
  if (window.Telegram?.WebApp) {
    const platform = window.Telegram.WebApp.platform
    if (['android', 'ios', 'mobile'].includes(platform)) {
      shareCheckMobile(message)
    } else {
      shareCheckDesktop(message)
    }
  } else {
    // Fallback to native share or Telegram web
    if (window.innerWidth <= 768) {
      shareCheckMobile(message)
    } else {
      shareCheckDesktop(message)
    }
  }
}

async function shareCheckMobile(message: string) {
  const translatedText = {
    en: '🎁 Cpay Wallet Check 🎁',
    es: '🎁 Cheque de Cpay Wallet 🎁',
    pr: '🎁 Cheque da Cpay Wallet 🎁',
    ru: '🎁 Чек Cpay Wallet 🎁',
    ar: '🎁 شيك محفظة Cpay 🎁',
    zh: '🎁 Cpay 钱包支票 🎁',
  }

  const textToShare = translatedText[currentLang] || translatedText.en
  const telegramLinkMobile = `https://t.me/share/url?url=${encodeURIComponent(textToShare)}&text=${encodeURIComponent(message)}`

  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openTelegramLink(telegramLinkMobile)
    return
  }

  // Try native Web Share API
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Check Created',
        text: message,
      })
      return
    } catch (err) {
      console.error('Share failed:', err)
    }
  }

  // Fallback to opening Telegram
  window.open(telegramLinkMobile, '_blank')
}

function shareCheckDesktop(message: string) {
  const translatedText = {
    en: '🎁 Cpay Wallet Check 🎁',
    es: '🎁 Cheque de Cpay Wallet 🎁',
    pr: '🎁 Cheque da Cpay Wallet 🎁',
    ru: '🎁 Чек Cpay Wallet 🎁',
    ar: '🎁 شيك محفظة Cpay 🎁',
    zh: '🎁 Cpay 钱包支票 🎁',
  }

  const textToShare = translatedText[currentLang] || translatedText.en
  const telegramLink = `https://t.me/share/url?url=${encodeURIComponent(textToShare)}&text=${encodeURIComponent(message)}`
  
  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openLink(telegramLink)
  } else {
    window.open(telegramLink, '_blank')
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

onMounted(() => {
  const interval = setInterval(() => {
    now.value = Date.now()
  }, 1000) // update every second

  onUnmounted(() => clearInterval(interval))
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