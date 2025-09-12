<template>
  <div class="flex flex-col items-center justify-start w-full text-white px-4">
    <!-- Content -->
    <back-button/>

    <div class="flex flex-col items-center w-full">
      <!-- Icon -->
      <div class="my-4 flex items-center justify-center w-24 h-24 rounded-full bg-blue-600">
        <img v-if="tokenImage" :src="tokenImage" class="w-12 h-12 rounded-full" />
      </div>

      <!-- Message -->
      <h1 class="text-[1.4rem] font-bold text-center w-full">
        Not enough {{ token }} to withdraw
      </h1>

      <div class="w-full text-gray-400 bg-[#292828] px-4 py-2 rounded-lg my-4">
        <table class="w-full text-start">
          <tr class="border-b border-[#383838]">
            <td class="py-2">Balance</td>
            <td class="text-end text-red-600">{{ balance }} {{ token }}</td>
          </tr>
          <tr class="border-b border-[#383838]">
            <td class="py-2">Withdrawals from</td>
            <td class="text-end text-white">{{ minWithdrawal }} {{ token }}</td>
          </tr>
          <tr>
            <td class="py-2">Fee</td>
            <td class="text-end text-white">{{ withdrawalFee }} {{ token }}</td>
          </tr>
        </table>
      </div>

      <p class="text-center w-full text-gray-400">
        Fees and limits for <span class="font-bold">{{ token }}</span> in the network <span class="font-bold">{{ chain }}</span> - (Full Name of the network).
      </p>

      <p v-if="errorMessage" class="text-red-500">{{ errorMessage }}</p>
    </div>

    <!-- Button at bottom -->
    <UButton
      :to="`/withdraw`"
      class="bottom-2 w-[calc(100%-2rem)] fixed rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
    >
      Back
    </UButton>
  </div>
</template>


<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useTokenApi } from '~/composables/useTokenApi'
import { useBalanceApi } from '~/composables/useBalanceApi'

const route = useRoute()

const token = ref('')
const chain = ref('')
const balance = ref(0)
const withdrawalFee = ref(0) 
const minWithdrawal = ref(0)
const tokenImage = ref('')
const errorMessage = ref('')

const { getAllTokens } = useTokenApi()
const { getBalances } = useBalanceApi()

onMounted(async () => {
  token.value = route.query.token as string
  chain.value = route.query.chain as string

  try {
    // Fetch all tokens to get the image
    const tokens = await getAllTokens()
    const tokenData = tokens.find(t => t.symbol === token.value)

    if (tokenData) {
      tokenImage.value = tokenData.imageDataUrl || ''
      withdrawalFee.value = tokenData.withdrawalFee || 0
      minWithdrawal.value = tokenData.minWithdrawal || 0
    }

    // Fetch balances
    const balanceRes = await getBalances()
    if (balanceRes.status === 'success') {
      balance.value = balanceRes.data.available[token.value] || 0
      // Example: set fee and minWithdraw (replace with actual API if available)
    } else {
      errorMessage.value = 'Failed to fetch balances'
    }
  } catch (err) {
    errorMessage.value = 'Failed to fetch data'
  }
  console.log('Token:', token.value, 'Chain:', chain.value, 'Balance:', balance.value)
})
</script>
