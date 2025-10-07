<template>
  <div class="flex flex-col mt-4 items-center justify-center w-full">
      <!-- QR and Address Section -->
        <div v-if="loading" class="flex flex-col items-center justify-center">
          <Spinner />
          <span class="text-gray-400">Loading transaction...</span>
        </div>
        
        <div v-else-if="error" class="text-red-500">{{ error }}</div>
        <div v-else class="flex flex-col items-center">
          <!-- QR Code -->
          <div class="flex flex-col items-center bg-[#242424] rounded-lg">
            <img
              :src="qrDataUrl"
              alt="Deposit QR"
              class="w-64 h-64 mt-2 bg-white rounded-lg"
            />

            <div
              class="text-center text-sm flex items-center justify-center max-w-[17rem] text-[#929292]"
            >
              <p
                class="flex flex-wrap items-center justify-center gap-1 py-4 px-4"
              >
                <span>Send only</span>

                <!-- Token -->
                <span class="flex items-center gap-1">
                  <img
                    v-if="tokenImage"
                    :src="tokenImage"
                    class="w-4 h-4 rounded-full"
                  />
                  <span class="text-[#9b9b9b] font-bold">{{ token }}</span>
                </span>

                <span>via</span>

                <!-- Chain -->
                <span class="flex items-center gap-1">
                  <img
                    v-if="chainImage"
                    :src="chainImage"
                    class="w-4 h-4 rounded-full"
                  />
                  <span class="text-[#9b9b9b] font-bold">{{
                    chainFullName
                  }}</span>
                </span>

                <span>to this address, otherwise coins will be lost.</span>
              </p>
            </div>

            <div
              class="flex flex-col w-full border-t-1 border-b-1 border-[#313131] items-center justify-center px-4"
            >
              <p class="space-x-1 py-3">
                <span class="text-[#929292] text-sm">Min deposit:</span
                ><span class="text-[#9b9b9b] text-sm font-semibold"
                  >{{ minDeposit }} {{ token }}</span
                >
              </p>
            </div>

            <div class="flex flex-col items-center py-2">
              <UButton
                icon="uil:share"
                class="w-full text-blue-600 font-bold text-center flex items-center justify-center cursor-pointer hover:text-blue-800 px-0 bg-transparent hover:bg-transparent active:bg-transparent"
                @click="shareTelegram"
              >
                Share this Address
              </UButton>
            </div>
        </div>
      <div
        class="flex flex-col mt-4 items-center space-y-2"
      >
        <div
          class="text-[#9b9b9b] text-sm flex flex-row items-center text-center"
        >
          {{ token }} ({{ chain }})
          <span class="text-white px-1">•</span>
          <a 
            :href="explorerUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="text-blue-600 cursor-pointer flex items-center text-sm font-semibold justify-center flex-row"
          >
            Deposit Address
            <UIcon name="mi:arrow-right-up" class="w-4 h-4" />
          </a>
        </div>

          <div class="text-white flex break-all max-w-[17rem] flex-col items-center space-y-1 justify-center text-center">
            <p class="">{{ depositAddress }}</p>
            <Transition name="fade-scale" mode="out-in">
              <UIcon
                :key="copy"
                :name="copy ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
                class="w-5 h-5 flex self-center justify-self-center cursor-pointer duration-200 transition-transform text-[#9b9b9b]"
                @click="copyToClipboard"
              />
            </Transition>

        </div>
      </div>

      <!-- Action Buttons -->
      <div
        class="flex flex-col w-full my-6 self-center justify-self-center max-w-[17rem]"
      >
        <UButton
          v-if="token === 'TON'"
          @click="generateNewAddress"
          class="py-2 cursor-pointer rounded-sm w-full flex items-center justify-center bg-blue-600 hover:bg-blue-700 active:bg-blue-800"
        >
          <UIcon name="mingcute:wallet-line" class="w-5 h-5" />
          Deposit from TON Wallet
        </UButton>
        <!-- <UButton
          @click="generateNewAddress"
          class="py-2 font-bold cursor-pointer rounded-sm w-full flex items-center justify-center bg-transparent text-blue-600 hover:text-blue-800 hover:bg-transparent active:text-blue-800 active:bg-transparent"
        >
          <UIcon name="basil:add-outline" class="w-5 h-5" />
          Generate New Address
        </UButton> -->
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useFullDepositApi } from '@/composables/useDepositApi'
import { useTokenApi } from '@/composables/useTokenApi'
import { computed } from 'vue'

const route = useRoute()
const router = useRouter()

let copy = ref(false)
const tokenImage = ref('')
const minDeposit = ref('')
const toast = useToast()
const chainFullName = ref('')
const chainImage = ref('')
const token = ref('')
const chain = ref('')
const depositAddress = ref('')
const qrDataUrl = ref('')
const loading = ref(true)
const error = ref('')

const { getDepositWithQr } = useFullDepositApi()
const { getAllTokens, getChainsForToken } = useTokenApi()

declare global {
  interface Window {
    Telegram: any
  }
}

const chainExplorers: Record<string, string> = {
  // 🔹 Mainnets
  ETH: 'https://etherscan.io/address/',
  ETHEREUM: 'https://etherscan.io/address/',

  BEP20: 'https://bscscan.com/address/',
  BNB_SMART_CHAIN: 'https://bscscan.com/address/',
  BINANCE_SMART_CHAIN: 'https://bscscan.com/address/',

  TRON: 'https://tronscan.io/#/address/',
  TRX: 'https://tronscan.io/#/address/',

  TON: 'https://tonviewer.com/',

  MATIC: 'https://polygonscan.com/address/',
  POLYGON: 'https://polygonscan.com/address/',

  ARB: 'https://arbiscan.io/address/',
  ARBITRUM: 'https://arbiscan.io/address/',

  OP: 'https://optimistic.etherscan.io/address/',
  OPTIMISM: 'https://optimistic.etherscan.io/address/',

  AVAX: 'https://snowtrace.io/address/',
  AVALANCHE: 'https://snowtrace.io/address/',

  BASE: 'https://basescan.org/address/',
  
  FTM: 'https://ftmscan.com/address/',
  FANTOM: 'https://ftmscan.com/address/',

  CELO: 'https://celoscan.io/address/',
  GNOSIS: 'https://gnosisscan.io/address/',
  NEAR: 'https://nearblocks.io/address/',
  
  SOL: 'https://solscan.io/account/',
  SOLANA: 'https://solscan.io/account/',

  ZKSYNC: 'https://explorer.zksync.io/address/',
  SCROLL: 'https://scrollscan.com/address/',
  LINEA: 'https://lineascan.build/address/',
  MANTLE: 'https://mantlescan.xyz/address/',
  BLAST: 'https://blastscan.io/address/',
  METIS: 'https://andromeda-explorer.metis.io/address/',
  AURORA: 'https://explorer.aurora.dev/address/',

  GOERLI: 'https://goerli.etherscan.io/address/',
  SEPOLIA: 'https://sepolia.etherscan.io/address/',
  MUMBAI: 'https://mumbai.polygonscan.com/address/',
  BSCTEST: 'https://testnet.bscscan.com/address/',
  ARBSEPOLIA: 'https://sepolia.arbiscan.io/address/',
  OPSEPOLIA: 'https://sepolia-optimism.etherscan.io/address/',
}

const explorerUrl = computed(() => {
  const key = chain.value?.toUpperCase().trim().replace(/\s+/g, '')
  const base = chainExplorers[key]

  if (base && depositAddress.value) {
    return `${base}${depositAddress.value}`
  }
  return `https://www.google.com/search?q=${encodeURIComponent(
    `${chain.value} explorer ${depositAddress.value}`
  )}`
})

onMounted(async () => {
  const tokenParam = route.query.token as string
  const chainParam = route.query.chain as string
  const chainImageParam = route.query.chainImage as string
  const tokenImageParam = route.query.tokenImage as string

  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.enableClosingConfirmation()
  }

  if (!tokenParam) {
    router.push('/deposit')
    return
  }

  token.value = tokenParam
  chain.value = chainParam || 'Default'

  try {
    // --- 1. Load token image ---
    const tokens = await getAllTokens()
    const selectedToken = tokens.find((t) => t.symbol === tokenParam)
    const chains = await getChainsForToken(tokenParam)
    const selectedChain = chains.find((c) => c.name === chainParam)
    chainFullName.value = selectedChain?.fullName || ''

    if (tokenImageParam) {
      tokenImage.value = tokenImageParam
      console.log(selectedToken?.minDeposit + ' MIN DEPOSIT')
      minDeposit.value = selectedToken?.minDeposit || ''
    } else if (selectedToken?.imageBase64 && selectedToken?.imageType) {
      tokenImage.value = `data:${selectedToken.imageType};base64,${selectedToken.imageBase64}`
      minDeposit.value = selectedToken?.minDeposit || ''
    }
    // --- 2. Load chain image for this token ---
    if (chainImageParam) {
      chainImage.value = chainImageParam
    } else if (selectedChain?.imageBase64 && selectedChain?.imageType) {
      chainImage.value = `data:${selectedChain.imageType};base64,${selectedChain.imageBase64}`
    }
  } catch (err) {
    console.error('Failed to load token or chain images:', err)
  }

  // --- 3. Deposit address + QR ---
  try {
    const response = await getDepositWithQr(chainParam, tokenParam)
    if (response.status === 'success') {
      depositAddress.value = response.data.address
      qrDataUrl.value = response.data.qrDataUrl
    } else {
      error.value = response.message
    }
  } catch (err) {
    console.error(err)
    error.value = 'Failed to fetch deposit info'
  } finally {
    loading.value = false
  }

  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp

    WebApp.ready() // mark WebApp as ready
    WebApp.expand() // optional: expand to full height

    // Show the back button in the Telegram header
    WebApp.BackButton.show()

    // Handle the back button click
    WebApp.BackButton.onClick(() => {
      const token = route.query.token || '' // or whatever token you want to use
      router.push(`/deposit/chain?token=${token}`)
    })
  }
})

const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(depositAddress.value)
    copy.value = true

    setTimeout(() => {
      copy.value = false
    }, 2000)
  } catch (err) {
    alert('Failed to copy address')
    copy.value = false
    console.error(err)
  }
}

const shareTelegramMobile = async () => {
  const message = `💰 Here's my address for 🪙 ${token.value} on 💎 ${chainFullName.value}:\n\n${depositAddress.value}`;
  const encodedMessage = encodeURIComponent(message);
  const tgWebShareUrl = `https://t.me/share/url?text=${encodedMessage}`;

try {
  if (window.Telegram?.WebApp) {
    const platform = window.Telegram.WebApp.platform;

    if (['android', 'ios', 'mobile'].includes(platform)) {
      window.Telegram.WebApp.openTelegramLink(tgWebShareUrl);
      return;
    }
  }

  if (navigator.share) {
    await navigator.share({
      title: 'Deposit Address',
      text: message,
    });
    return;
  }

  const opened = window.open(tgWebShareUrl, '_blank');

  await navigator.clipboard.writeText(message);
  if (opened) {
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.showAlert('Message opened in Telegram!');
    } else {
      alert('Message opened in Telegram!');
    }
  }
} catch (err) {
  console.error(err)
  if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.showAlert('Failed to open Telegram!');
  } else {
    alert('Failed to open Telegram!');
  }
}
}


// Desktop / Telegram client sharing
const shareTelegramDesktop = () => {
  const message = `💰 Here's my address for 🪙 ${token.value} on 💎 ${chainFullName.value}:\n\n${depositAddress.value}`;
  const telegramLink = `https://t.me/share/url?url=Cpay&text=${encodeURIComponent(message)}`;

  try {
    const opened = window.open(telegramLink, '_blank');

    if (opened) {
      // Show a simple notification that message is being shared
      if (window.Telegram?.WebApp) {
        window.Telegram.WebApp.showAlert('Message has been copied to clipboard! You can now share it in Telegram.');
      } else {
        // Fallback browser notification`
        alert('Message opened in Telegram!');
      }
    }
  } catch (err) {
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.showAlert('Failed to open Telegram!');
    } else {
      alert('Failed to open Telegram!');
    }
  }
};

const shareTelegram = () => {
  if (window.Telegram?.WebApp) {
    const platform = window.Telegram.WebApp.platform;

    if (['android', 'ios', 'mobile'].includes(platform)) {
      shareTelegramMobile();
    } else if (['tdesktop', 'macos', 'web'].includes(platform)) {
      shareTelegramDesktop();
      window.open(platform, '_blank'); 
    } else {
      // Unknown platform fallback
      shareTelegramDesktop();
    }
  } else {
    // Not inside Telegram: detect mobile vs desktop via window width
    if (window.innerWidth <= 768) {
      shareTelegramMobile();
    } else {
      shareTelegramDesktop();
    }
  }
};




// const generateNewAddress = async () => {
//   loading.value = true
//   try {
//     const response = await getDepositWithQr(chain.value, token.value)
//     if (response.status === 'success') {
//       depositAddress.value = response.data.address
//       qrDataUrl.value = response.data.qrDataUrl
//     } else {
//       error.value = response.message
//     }
//   } catch (err) {
//     error.value = 'Failed to generate new address'
//   } finally {
//     loading.value = false
//   }
// }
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
