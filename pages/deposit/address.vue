<template>
  <div class="flex flex-col mt-4 items-center justify-center w-full">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center">
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="errorMessage" class="text-red-500 text-center px-4">
      {{ $t(errorMessage) }}
    </div>

    <!-- Success State -->
    <div v-else-if="depositData" class="flex flex-col items-center">
      <!-- QR Code Section -->
      <div class="flex flex-col items-center bg-[#242424] rounded-lg">
        <img
          v-if="depositData.qrDataUrl"
          :src="depositData.qrDataUrl"
          alt="Deposit QR"
          class="w-64 h-64 mt-2 bg-white rounded-lg"
        />
        <div
          v-else
          class="w-64 h-64 mt-2 bg-gray-700 rounded-lg flex items-center justify-center"
        >
          <span class="text-gray-400">{{ $t('qrNotAvailable') }}</span>
        </div>

        <!-- Token & Chain Info -->
        <div
          class="text-center text-sm flex items-center justify-center max-w-[17rem] text-[#929292]"
        >
          <p class="flex flex-wrap items-center justify-center gap-1 py-4 px-4">
            <span>{{ $t('sendOnly') }}</span>

            <!-- Token -->
            <span class="flex items-center gap-1">
              <img
                v-if="tokenImage"
                :src="tokenImage"
                class="w-4 h-4 rounded-full"
              />
              <span class="text-[#9b9b9b] font-bold">{{ tokenSymbol }}</span>
            </span>

            <span>{{ $t('via') }}</span>

            <!-- Chain -->
            <span class="flex items-center gap-1">
              <img
                v-if="chainImage"
                :src="chainImage"
                class="w-4 h-4 rounded-full"
              />
              <span class="text-[#9b9b9b] font-bold">{{ chainFullName }}</span>
            </span>

            <span>{{ $t('toThisAddress') }}</span>
          </p>
        </div>

        <!-- Min Deposit Info -->
        <div
          class="flex flex-col w-full border-t-1 border-b-1 border-[#313131] items-center justify-center px-4"
        >
          <p class="space-x-1 py-3">
            <span class="text-[#929292] text-sm">{{ $t('minDeposit') }}</span>
            <span class="text-[#9b9b9b] text-sm font-semibold">
              {{ minDeposit || '—' }} {{ tokenSymbol }}
            </span>
          </p>
        </div>

        <!-- Share Button -->
        <div class="flex flex-col items-center py-2">
          <UButton
            icon="uil:share"
            class="w-full text-blue-600 font-bold text-center flex items-center justify-center cursor-pointer hover:text-blue-800 px-0 bg-transparent hover:bg-transparent active:bg-transparent"
            @click="shareTelegram"
          >
            {{ $t('shareAddress') }}
          </UButton>
        </div>
      </div>

      <!-- Address Display -->
      <div class="flex flex-col mt-4 items-center space-y-2">
        <div
          class="text-[#9b9b9b] text-sm flex flex-row items-center text-center"
        >
          {{ tokenSymbol }} ({{ chainName }})
          <span class="text-white px-1">•</span>
          <a
            :href="explorerUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="text-blue-600 cursor-pointer flex items-center text-sm font-semibold justify-center flex-row"
          >
            {{ $t('depositAddress') }}
            <UIcon name="mi:arrow-right-up" class="w-4 h-4" />
          </a>
        </div>

        <div
          class="text-white flex break-all max-w-[17rem] flex-col items-center space-y-1 justify-center text-center"
        >
          <p>{{ depositData.address }}</p>
          <Transition name="fade-scale" mode="out-in">
            <UIcon
              :key="isCopied"
              :name="isCopied ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
              class="w-5 h-5 flex self-center justify-self-center cursor-pointer duration-200 transition-transform text-[#9b9b9b]"
              @click="copyToClipboard"
            />
          </Transition>
        </div>
      </div>

      <!-- Action Buttons -->
      <div
        v-if="tokenSymbol === 'TON'"
        class="flex flex-col w-full my-6 self-center justify-self-center max-w-[17rem]"
      >
        <UButton
          @click="openTonWallet"
          class="py-2 cursor-pointer rounded-sm w-full flex items-center justify-center bg-blue-600 hover:bg-blue-700 active:bg-blue-800"
        >
          <UIcon name="mingcute:wallet-line" class="w-5 h-5" />
          {{ $t('depositFromTON') }}
        </UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDepositStore } from '@/stores/useDepositStore'

// ----- Composables & Router -----
const route = useRoute()
const router = useRouter()
const depositStore = useDepositStore()

// ----- State -----
const isCopied = ref(false)
const depositData = ref<{ address: string; qrDataUrl: string | null } | null>(null)
const tokenImage = ref('')
const chainImage = ref('')
const minDeposit = ref('')
const chainFullName = ref('')

// ----- URL Params -----
const tokenSymbol = computed(() => (route.query.token as string) || '')
const chainName = computed(() => (route.query.chain as string) || '')

// ----- Loading & Error States -----
const isLoading = computed(() => {
  return (
    depositStore.loading.tokens ||
    depositStore.isChainsLoading(tokenSymbol.value) ||
    depositStore.isAddressLoading(chainName.value)
  )
})

const errorMessage = computed(() => {
  return (
    depositStore.error.tokens ||
    depositStore.error.chains[tokenSymbol.value.toUpperCase()] ||
    depositStore.error.address[chainName.value] ||
    null
  )
})

// ----- Chain Explorers Map -----
const chainExplorers: Record<string, string> = {
  ETH: 'https://etherscan.io/address/',
  BEP20: 'https://bscscan.com/address/',
  TRON: 'https://tronscan.io/#/address/',
  TON: 'https://tonviewer.com/',
  MATIC: 'https://polygonscan.com/address/',
  ARB: 'https://arbiscan.io/address/',
  OP: 'https://optimistic.etherscan.io/address/',
  AVAX: 'https://snowtrace.io/address/',
  BASE: 'https://basescan.org/address/',
  FTM: 'https://ftmscan.com/address/',
  CELO: 'https://celoscan.io/address/',
  GNOSIS: 'https://gnosisscan.io/address/',
  NEAR: 'https://nearblocks.io/address/',
  SOL: 'https://solscan.io/account/',
  ZKSYNC: 'https://explorer.zksync.io/address/',
  SCROLL: 'https://scrollscan.com/address/',
  LINEA: 'https://lineascan.build/address/',
  MANTLE: 'https://mantlescan.xyz/address/',
  BLAST: 'https://blastscan.io/address/',
  METIS: 'https://andromeda-explorer.metis.io/address/',
  AURORA: 'https://explorer.aurora.dev/address/',
}

const explorerUrl = computed(() => {
  const key = chainName.value?.toUpperCase().trim().replace(/\s+/g, '')
  const base = chainExplorers[key]
  if (base && depositData.value?.address) {
    return `${base}${depositData.value.address}`
  }
  return `https://www.google.com/search?q=${encodeURIComponent(
    `${chainName.value} explorer ${depositData.value?.address || ''}`
  )}`
})

// ----- Telegram WebApp Integration -----
declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        ready: () => void
        expand: () => void
        enableClosingConfirmation: () => void
        BackButton: {
          show: () => void
          onClick: (cb: () => void) => void
        }
        platform: string
        openTelegramLink: (url: string) => void
        openLink: (url: string) => void
      }
    }
  }
}

// ----- Lifecycle: onMounted -----
onMounted(async () => {
  // Validate required params
  if (!tokenSymbol.value) {
    router.push('/deposit')
    return
  }

  // Initialize Telegram WebApp
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.enableClosingConfirmation()
    
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => {
      router.push(`/deposit/chain?token=${tokenSymbol.value}`)
    })
  }

  try {
    // 1. Fetch tokens list (with caching from store)
    await depositStore.fetchTokens()
    const token = depositStore.getTokenBySymbol(tokenSymbol.value)
    
    if (token) {
      minDeposit.value = token.minDeposit?.toString() || ''
      if (token.imageBase64 && token.imageType) {
        tokenImage.value = `data:${token.imageType};base64,${token.imageBase64}`
      }
    }

    // 2. Fetch chains for token (with caching from store)
    if (chainName.value) {
      const chains = await depositStore.fetchChainsForToken(tokenSymbol.value)
      const chain = chains.find(c => c.name === chainName.value)
      
      if (chain) {
        chainFullName.value = chain.fullName || chainName.value
        if (chain.imageBase64 && chain.imageType) {
          chainImage.value = `data:${chain.imageType};base64,${chain.imageBase64}`
        }
      }
    }

    // Use URL params for images if provided (for direct navigation)
    const tokenImageParam = route.query.tokenImage as string
    const chainImageParam = route.query.chainImage as string
    
    if (tokenImageParam) {
      tokenImage.value = tokenImageParam
    }
    if (chainImageParam) {
      chainImage.value = chainImageParam
    }

    // 3. Fetch deposit address + QR (primary data)
    depositData.value = await depositStore.getDepositWithQr(
      chainName.value,
      tokenSymbol.value
    )
  } catch (err) {
    console.error('Failed to load deposit data:', err)
  }
})

// ----- Actions -----

/**
 * Copy deposit address to clipboard
 */
async function copyToClipboard() {
  if (!depositData.value?.address) return

  try {
    await navigator.clipboard.writeText(depositData.value.address)
    isCopied.value = true
    setTimeout(() => (isCopied.value = false), 2000)
  } catch (err) {
    console.error('Failed to copy address:', err)
    alert('Failed to copy address')
    isCopied.value = false
  }
}

/**
 * Share deposit address via Telegram
 */
function shareTelegram() {
  if (!depositData.value?.address) return

  const message = `💰 Here's my address for 🪙 ${tokenSymbol.value} on 💎 ${chainFullName.value}:\n\n${depositData.value.address}`
  
  if (window.Telegram?.WebApp) {
    const platform = window.Telegram.WebApp.platform
    if (['android', 'ios', 'mobile'].includes(platform)) {
      shareTelegramMobile(message)
    } else {
      shareTelegramDesktop(message)
    }
  } else {
    // Fallback to native share or Telegram web
    if (window.innerWidth <= 768) {
      shareTelegramMobile(message)
    } else {
      shareTelegramDesktop(message)
    }
  }
}

/**
 * Share on mobile platforms
 */
async function shareTelegramMobile(message: string) {
  const encodedMessage = encodeURIComponent(message)
  const tgWebShareUrl = `https://t.me/share/url?text=${encodedMessage}`

  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openTelegramLink(tgWebShareUrl)
    return
  }

  // Try native Web Share API
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Deposit Address',
        text: message,
      })
      return
    } catch (err) {
      console.error('Share failed:', err)
    }
  }

  // Fallback to opening Telegram
  window.open(tgWebShareUrl, '_blank')
}

/**
 * Share on desktop platforms
 */
function shareTelegramDesktop(message: string) {
  const telegramLink = `https://t.me/share/url?url=💸&text=${encodeURIComponent(message)}`
  
  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openLink(telegramLink)
  } else {
    window.open(telegramLink, '_blank')
  }
}

/**
 * Open TON wallet for deposit (TON-specific feature)
 */
function openTonWallet() {
  if (!depositData.value?.address) return
  
  // TON wallet deep link
  const tonDeepLink = `ton://transfer/${depositData.value.address}`
  
  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openLink(tonDeepLink)
  } else {
    window.open(tonDeepLink, '_blank')
  }
}
</script>

<style scoped>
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