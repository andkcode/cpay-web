<template>
  <div class="flex flex-col mt-4 items-center justify-center w-full">
    <div class="rounded-lg w-full">
      <!-- QR and Address Section -->
      <div class="rounded-lg">
        <div v-if="loading" class="flex flex-col items-center justify-center">
          <Spinner />
          <span class="text-gray-400">Loading transaction...</span>
        </div>
        <div v-else-if="error" class="text-red-500">{{ error }}</div>
        <div v-else class="flex flex-col items-center gap-6">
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
                @click="shareAddress"
              >
                Share this Address
              </UButton>
            </div>
          </div>
        </div>
      </div>

      <div
        class="flex flex-col mt-6 items-center justify-self-center space-y-2 max-w-[17rem]"
      >
        <span
          class="text-[#9b9b9b] text-sm flex flex-row items-center text-center"
        >
          {{ token }} ({{ chain }})
          <span class="text-white px-1">•</span>
          <NuxtLink
            class="gap-1 text-blue-600 flex items-center text-sm font-semibold justify-center flex-row"
          >
            Deposit Address
            <UIcon name="entypo:link" class="w-3 h-3" />
          </NuxtLink>
        </span>

        <div
          class="flex items-center justify-center flex-wrap rounded-md w-full"
        >
          <p class="text-white break-all text-center">
            {{ depositAddress }}
            <Transition name="fade-scale" mode="out-in">
              <UIcon
                :key="copy"
                :name="copy ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
                class="w-5 h-5 cursor-pointer duration-200 transition-transform text-[#9b9b9b]"
                @click="copyToClipboard"
              />
            </Transition>
          </p>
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
        <UButton
          @click="generateNewAddress"
          class="py-2 font-bold cursor-pointer rounded-sm w-full flex items-center justify-center bg-transparent text-blue-600 hover:text-blue-800 hover:bg-transparent active:text-blue-800 active:bg-transparent"
        >
          <UIcon name="basil:add-outline" class="w-5 h-5" />
          Generate New Address
        </UButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useFullDepositApi } from '@/composables/useDepositApi'
import { useTokenApi } from '@/composables/useTokenApi'

const route = useRoute()
const router = useRouter()

let copy = ref(false)
const tokenImage = ref('')
const minDeposit = ref('')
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

const shareAddress = async () => {
  const message = `💰 Deposit address for ${token.value} (${chainFullName.value}):\n${depositAddress.value}`

  const WebApp = window.Telegram?.WebApp

  // --- Ensure Telegram context is fresh ---
  if (WebApp) {
    try {
      WebApp.ready()
      WebApp.expand()

      // Try Telegram’s native share first
      await WebApp.shareMessage(message)

      // Optional confirmation (works only if no exception)
      WebApp.showPopup({
        title: 'Shared!',
        message: 'Your deposit address was successfully shared.',
        buttons: [{ id: 'ok', type: 'ok', text: 'OK' }]
      })
      return
    } catch (err: any) {
      console.warn('Telegram share failed:', err)

      // Handle the MESSAGE_EXPIRED or other Telegram errors
      if (err?.error === 'MESSAGE_EXPIRED' || err?.code === 'MESSAGE_EXPIRED') {
        console.log('Session expired — using Telegram fallback link')
        WebApp.openTelegramLink(
          `https://t.me/share/url?text=${encodeURIComponent(message)}`
        )
        return
      }
    }
  }

  // --- Browser fallback (outside Telegram) ---
  if (navigator.share) {
    try {
      await navigator.share({ text: message })
      return
    } catch (e) {
      console.error('Web Share API failed:', e)
    }
  }

  // --- Ultimate fallback: copy to clipboard ---
  try {
    await navigator.clipboard.writeText(message)
    alert('Address copied to clipboard!')
  } catch {
    alert('Please copy the address manually.')
  }
}

const generateNewAddress = async () => {
  loading.value = true
  try {
    const response = await getDepositWithQr(chain.value, token.value)
    if (response.status === 'success') {
      depositAddress.value = response.data.address
      qrDataUrl.value = response.data.qrDataUrl
    } else {
      error.value = response.message
    }
  } catch (err) {
    error.value = 'Failed to generate new address'
  } finally {
    loading.value = false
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
