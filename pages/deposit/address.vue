<template>
  <div class="flex flex-col mt-4 items-center justify-center w-full ">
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
          <div class="flex flex-col items-center space-y-4 bg-gray-800 pt-4 rounded-lg">
            <img :src="qrDataUrl" alt="Deposit QR" class="w-64 h-64 p-2 bg-white rounded-lg" />

            <div class="text-center text-sm max-w-[20rem] text-gray-400">
              <div class="flex flex-wrap items-center justify-center gap-2">
                <span>Send only</span>

                <!-- Token -->
                <div class="flex items-center gap-1">
                  <img v-if="tokenImage" :src="tokenImage" class="w-5 h-5 rounded-full" />
                  <span class="text-white font-bold">{{ token }}</span>
                  <span>via</span>
                </div>

                <!-- Chain -->
                <div class="flex items-center gap-1">
                  <img v-if="chainImage" :src="chainImage" class="w-5 h-5 rounded-full" />
                  <span class="text-white font-bold">{{ chain }}</span>
                </div>

                <!-- Final Text -->
                <span class="whitespace-normal">
                  to this address, otherwise coins will be lost.
                </span>
              </div>

              <p class="mt-2 border-t-1 border-b-1 py-3 text-center border-gray-700">
                Min deposit: <span class="text-white font-bold">{{ minDeposit }} {{ token }}</span>
              </p>
              <UButton class="w-full text-blue-600 font-bold text-center flex items-center justify-center pb-3 pt-3 cursor-pointer hover:text-blue-800 px-0 bg-transparent hover:bg-transparent active:bg-transparent" @click="shareAddress">
                <UIcon name="uil:share" class="w-4 h-4" />
                Share this Address
              </UButton>
            </div>
          </div>

          <!-- Address Section -->
          <div class="w-full flex flex-col justify-center items-center max-w-[30rem]">
            <span class="text-white flex flex-row font-bold text-center">{{ token }} ({{ chain }}) | <NuxtLink class="pl-1 gap-1 text-blue-600 flex items-center justify-center flex-row">Deposit Address<UIcon name="entypo:link" class="w-3 h-3" /></NuxtLink></span>
            <div class="rounded gap-1 text-center flex items-center justify-center pt-2">
              <p class="text-white font-mono break-all">{{ depositAddress }}</p>
              <UButton @click="copyToClipboard" class="flex items-center text-center justify-center text-gray-400 hover:text-white px-0 py-0 bg-transparent hover:bg-transparent active:bg-transparent">
                <UIcon name="mi:copy" class="w-5 h-5" />
              </UButton>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="flex flex-col w-full gap-3 max-w-[30rem]">
            <UButton v-if="token === 'TON'" @click="generateNewAddress" class="py-2 cursor-pointer rounded-sm w-full flex items-center justify-center bg-blue-600 hover:bg-blue-700 active:bg-blue-800">
              <UIcon name="mingcute:wallet-line" class="w-5 h-5" />
              Deposit from TON Wallet
            </UButton>
            <UButton @click="generateNewAddress" class="py-2 font-bold cursor-pointer rounded-sm w-full flex items-center justify-center bg-transparent text-blue-600 hover:text-blue-800 hover:bg-transparent active:text-blue-800 active:bg-transparent">
              <UIcon name="basil:add-outline" class="w-5 h-5" />
              Generate New Address
            </UButton>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useFullDepositApi } from '~/composables/useDepositApi'

const route = useRoute()
const router = useRouter()

const tokenImage = ref('')
const minDeposit = ref('')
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
  const tokenImageParam = route.query.tokenImage as string

  if (!tokenParam) {
    router.push('/deposit')
    return
  }

  token.value = tokenParam
  chain.value = chainParam || 'Default'

  try {
    // --- 1. Load token image ---
    const tokens = await getAllTokens()
    const selectedToken = tokens.find(t => t.symbol === tokenParam)

    if (tokenImageParam) {
      tokenImage.value = tokenImageParam
      console.log(electedToken?.minDeposit + " MIN DEPOSIT")
      minDeposit.value = selectedToken?.minDeposit || ''
    } else if (selectedToken?.imageBase64 && selectedToken?.imageType) {
      tokenImage.value = `data:${selectedToken.imageType};base64,${selectedToken.imageBase64}`
      minDeposit.value = selectedToken?.minDeposit || ''
    }

    // --- 2. Load chain image for this token ---
  if (chainParam) {
    const chains = await getChainsForToken(tokenParam)
    if (chains?.status === 'success' && Array.isArray(chains.data)) {
      const selectedChain = chains.data.find(
        c => c.symbol === chainParam || c.name === chainParam || c.id.toString() === chainParam
      )
      if (selectedChain?.imageBase64 && selectedChain?.imageType) {
        chainImage.value = `data:${selectedChain.imageType};base64,${selectedChain.imageBase64}`
      }
    }
  }
  } catch (err) {
    console.error('Failed to load token/chain images', err)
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

    WebApp.ready()           // mark WebApp as ready
    WebApp.expand()          // optional: expand to full height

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
    alert('Address copied to clipboard!')
  } catch (err) {
    alert('Failed to copy address')
    console.error(err)
  }
}

const shareAddress = async () => {
  try {
    await navigator.share({
      title: `${token.value} Deposit Address`,
      text: `My ${token.value} deposit address on ${chain.value}: ${depositAddress.value}`,
      url: window.location.href
    })
  } catch (err) {
    copyToClipboard()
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
