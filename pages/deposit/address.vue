<template>
  <div class="flex flex-col mt-4 items-center justify-center w-full ">
    <div class="rounded-lg w-full">
      <!-- QR and Address Section -->
      <div class="rounded-lg">
        <div v-if="loading" class="text-gray-400">Loading deposit details...</div>
        <div v-else-if="error" class="text-red-500">{{ error }}</div>
        <div v-else class="flex flex-col items-center gap-6">
          <!-- QR Code -->
          <div class="flex flex-col items-center space-y-4 bg-[#29323e] py-4 rounded-lg">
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

              <p class="mt-2">
                Min deposit: <span class="text-white font-bold">1 {{ token }}</span>
              </p>
            </div>
          </div>

          <!-- Address Section -->
          <div class="w-full">
            <div class="flex items-center justify-between gap-2 p-3 rounded">
              <p class="text-white font-mono break-all">{{ depositAddress }}</p>
              <button @click="copyToClipboard" class="text-gray-400 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="flex flex-col w-full gap-3">
            <button 
              @click="shareAddress" 
              class="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 rounded text-white font-medium flex items-center justify-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              Share this address
            </button>
            <button 
              @click="generateNewAddress" 
              class="w-full py-2 px-4 bg-[#1f2937] hover:bg-[#263445] rounded text-white font-medium flex items-center justify-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Generate New Address
            </button>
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
const chainImage = ref('')
const token = ref('')
const chain = ref('')
const depositAddress = ref('')
const qrDataUrl = ref('')
const loading = ref(true)
const error = ref('')

const { getDepositWithQr } = useFullDepositApi()
const { getAllTokens, getChainsForToken } = useTokenApi()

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
    } else if (selectedToken?.imageBase64 && selectedToken?.imageType) {
      tokenImage.value = `data:${selectedToken.imageType};base64,${selectedToken.imageBase64}`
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
