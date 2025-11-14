<template>
  <div class="flex flex-col mt-4 items-center justify-center w-full overflow-hidden">

    <!-- Error State -->
    <div v-if="hasError" class="text-red-500 text-center px-4">
      {{ errorMessage }}
    </div>

    <!-- Success State -->
    <div class="flex flex-col items-center">
      <!-- QR Code Section -->
      <div class="flex flex-col items-center bg-[#242424] rounded-lg">
        <img
          v-if="depositInfo?.qrDataUrl"
          :src="depositInfo.qrDataUrl"
          alt="Deposit QR"
          class="w-64 h-64 mt-2 bg-white rounded-lg"
        />
        <div
          v-else
          class="w-64 h-64 mt-2 bg-gray-700 rounded-lg flex items-center justify-center"
        >
          <div v-if="isLoading" class="flex flex-col items-center justify-center">
            <Spinner />
            <span class="text-gray-400">{{ $t('loading') }}</span>
        </div>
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
                v-if="getTokenIcon(token?.symbol)"
                :src="getTokenIcon(token?.symbol)"
                class="w-4 h-4 rounded-full"
              />
              <span class="text-[#9b9b9b] font-bold">{{ token?.symbol }}</span>
            </span>

            <span>{{ $t('via') }}</span>

            <!-- Chain -->
            <span class="flex items-center gap-1">
              <img
                v-if="getChainIcon(chain.name)"
                :src="getChainIcon(chain.name)"
                class="w-4 h-4 rounded-full"
              />
              <span class="text-[#9b9b9b] font-bold">{{ chain?.fullName }}</span>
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
              {{ token?.minDeposit || '—' }} {{ token?.symbol }}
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
          {{ token?.symbol }} ({{ chain?.name }})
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
          <p>{{ depositInfo?.address }}</p>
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
        v-if="token?.symbol === 'TON'"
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
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useDepositStore } from '@/stores/useDepositStore'
import { useTokenStore } from '@/stores/useTokenStore'

const depositInfo = ref<{ address: string | null; qrDataUrl: string | null } | null>(null)

const route = useRoute()
const depositStore = useDepositStore()
const tokenStore = useTokenStore()
const { depositError } = storeToRefs(depositStore)
const { getTokenIcon, getChainIcon, getTokenBySymbol } = tokenStore
const { getDepositWithQr } = depositStore

const chain = tokenStore.chainMap[String(route.params.chain || route.query.chain || '')]
const token = tokenStore.getTokenBySymbol(String(route.params.token || route.query.token || ''))

// ----- Reactive UI state used by template -----
const isLoading = computed(() => 
  depositStore.isLoadingDeposits
)

const hasError = computed(() => 
  !!depositError.value 
)

const errorMessage = computed(() => 
  depositError.value || 'Unknown error'
)

const langCookie = useCookie('i18n_redirected')
const currentLang = langCookie.value || 'en'

const isCopied = ref(false)

onMounted(async () => {
  if (!token?.symbol || !chain?.name) return

  try {
    const data = await getDepositWithQr(chain.name, token.symbol)
    depositInfo.value = data
  } catch (error) {
    console.error('Failed to fetch chains:', error)
  }
})

const explorerUrl = computed(() => {
  const key = (chain?.name || '').toUpperCase().trim().replace(/\s+/g, '')
  const base = chainExplorers[key]
  if (base && depositInfo.value?.address) {
    return `${base}${depositInfo.value?.address}`
  }
  return `https://www.google.com/search?q=${encodeURIComponent(
    `${chain?.name} explorer ${depositInfo.value?.address || ''}`
  )}`
})

// ----------------- Clipboard & TON wallet -----------------
async function copyToClipboard() {
  if (!depositInfo.value?.address) return
  try {
    await navigator.clipboard.writeText(depositInfo.value?.address)
    isCopied.value = true
    // reset copy status after 1.5s
    setTimeout(() => {
      isCopied.value = false
    }, 1500)
  } catch (err) {
    console.error('Copy failed:', err)
  }
}

function openTonWallet() {
  // Keep behavior simple — open TON wallet deep link or tonkeeper if available.
  // Do not change style or UI; this only opens the link.
  if (!depositInfo.value?.address) return
  const tonLink = `https://tonkeeper.com/transfer/${depositInfo.value?.address}`
  window.open(tonLink, '_blank')
}

const messages: Record<string, (token: string, chain: string, address: string) => string> = {
  en: (token, chain, address) =>
    `\n🌐 Network: **${chain}**\n🪙 Asset: **${token}**\n\n\`${address}\``,

  es: (token, chain, address) =>
    `\n🌐 Red: **${chain}**\n🪙 Activo: **${token}**\n\n\`${address}\``,

  pr: (token, chain, address) =>
    `\n🌐 Rede: **${chain}**\n🪙 Ativo: **${token}**\n\n\`${address}\``,

  ru: (token, chain, address) =>
    `\n🌐 Сеть: **${chain}**\n🪙 Актив: **${token}**\n\n\`${address}\``,

  ar: (token, chain, address) =>
    `\n🌐 الشبكة: **${chain}**\n🪙 الأصل: **${token}**\n\n\`${address}\``,

  zh: (token, chain, address) =>
    `\n🌐 网络: **${chain}**\n🪙 资产: **${token}**\n\n\`${address}\`}`,
}

/**
 * Share deposit address via Telegram
 */
function shareTelegram() {
  if (!depositInfo.value?.address) return

  const makeMessage = messages[currentLang] || messages.en
  const message = makeMessage(token?.symbol || '', chain?.name || '', depositInfo.value?.address || '')
  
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

async function shareTelegramMobile(message: string) {
  const translatedText = {
    en: '💎 Cpay Wallet Signature Address 💎',
    es: '💎 Dirección de firma de la billetera Cpay 💎',
    pr: '💎 Endereço de assinatura da carteira Cpay 💎',
    ru: '💎 Адрес подписи кошелька Cpay 💎',
    ar: '💎 عنوان التوقيع لمحفظة Cpay 💎',
    zh: '💎 Cpay 钱包签名地址 💎',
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
        title: 'Deposit Address',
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

function shareTelegramDesktop(message: string) {
  const translatedText = {
    en: '💎 Cpay Wallet Signature Address 💎',
    es: '💎 Dirección de firma de la billetera Cpay 💎',
    pr: '💎 Endereço de assinatura da carteira Cpay 💎',
    ru: '💎 Адрес подписи кошелька Cpay 💎',
    ar: '💎 عنوان التوقيع لمحفظة Cpay 💎',
    zh: '💎 Cpay 钱包签名地址 💎',
  }

  const textToShare = translatedText[currentLang] || translatedText.en
  const telegramLink = `https://t.me/share/url?url=${encodeURIComponent(textToShare)}&text=${encodeURIComponent(message)}`
  
  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.openLink(telegramLink)
  } else {
    window.open(telegramLink, '_blank')
  }
}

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