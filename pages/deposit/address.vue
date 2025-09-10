<template>
  <div class="flex flex-col items-center justify-center w-full ">
    <!-- <BackButton/> -->

    <div class="rounded-lg w-full">
      <h2 class="text-xl font-bold text-white mb-4">Crypto Bot</h2>

      <!-- QR and Address Section -->
      <div class="rounded-lg p-6">
        <div v-if="loading" class="text-gray-400">Loading deposit details...</div>
        <div v-else-if="error" class="text-red-500">{{ error }}</div>
        <div v-else class="flex flex-col items-center gap-6">
          <!-- QR Code -->
          <div class="flex flex-col items-center gap-4 bg-[#29323e] px-4 py-8 rounded-lg">
            <img :src="qrDataUrl" alt="Deposit QR" class="w-64 h-64 p-2 bg-white rounded-lg" />

            <!-- Warning Text -->
            <div class="text-center text-sm">
              <p class="text-gray-400">
                Send only {{ token }} via {{ chain }} to this address, 
                otherwise coins will be lost.
              </p>
              <p class="text-gray-400 mt-2">
                Min deposit: <span class="text-white">1 {{ token }}</span>
              </p>
            </div>
          </div>
          <!-- Address Section -->
          <div class="w-full">
            <div class="flex items-center justify-between gap-2  p-3 rounded">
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

const token = ref('')
const chain = ref('')
const depositAddress = ref('')
const qrDataUrl = ref('')
const loading = ref(true)
const error = ref('')

const { getDepositWithQr } = useFullDepositApi()

onMounted(async () => {
  const tokenParam = route.query.token as string
  const chainParam = route.query.chain as string
  if (!tokenParam) {
    router.push('/deposit')
    return
  }
  token.value = tokenParam
  chain.value = chainParam || 'Default'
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
