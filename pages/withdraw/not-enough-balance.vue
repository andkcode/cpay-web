<template>
  <div class="flex flex-col items-center justify-start w-full text-white px-4">
    <div class="flex flex-col items-center w-full">
      <!-- Icon -->
      <div
        class="my-4 relative flex items-center justify-center w-22 h-22 rounded-full bg-blue-600"
      >
        <img
          v-if="tokenImage"
          :src="tokenImage"
          class="w-12 h-12 rounded-full"
        />
        <span
          class="py-1 px-1 bottom-0 right-0 border-2 border-[#232323] bg-red-500 flex justify-center items-center absolute rounded-full"
          ><UIcon name="pepicons-pop:line-x" class="px-0 py-0"
        /></span>
      </div>

      <!-- Message -->
      <h1 class="text-2xl font-bold text-center w-full">
        {{ $t('notEnough') }} {{ token }} {{ $t('toWithdraw') }}
      </h1>

      <div class="w-full text-gray-400 bg-[#232323] px-4 py-1 rounded-lg my-4">
        <table class="w-full text-start">
          <tr class="border-b border-[#2c2c2c]">
            <td class="py-3">{{ $t('balance') }}</td>
            <td class="text-end font-semibold text-red-500">
              {{ balance }} {{ token }}
            </td>
          </tr>
          <tr class="border-b border-[#2c2c2c]">
            <td class="py-3">{{ $t('withdrawFrom') }}</td>
            <td class="text-end font-semibold text-white">
              {{ minWithdrawal }} {{ token }}
            </td>
          </tr>
          <tr>
            <td class="py-3">{{ $t('fee') }}</td>
            <td class="text-end font-semibold text-white">
              {{ withdrawalFee }} {{ token }}
            </td>
          </tr>
        </table>
      </div>

      <p class="text-center w-full text-gray-400">
        {{ $t('feesAndLimits') }}
        <span class="font-semibold">{{ token }}</span> {{ $t('inTheNetwork') }}
        <span class="font-semibold">{{ chainFullName }} - {{ chain }}</span
        >.
      </p>

      <p v-if="errorMessage" class="text-red-500">{{ errorMessage }}</p>
    </div>

    <!-- Button at bottom -->
    <UButton
      :to="`/`"
      class="bottom-1 w-[calc(100%-2rem)] mb-2 fixed rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
    >
      {{ $t('back') }}
    </UButton>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceApi } from '@/composables/useBalanceApi'

const route = useRoute()

const token = ref('')
const chain = ref('')
const chainFullName = ref('')
const balance = ref(0)
const withdrawalFee = ref(0)
const minWithdrawal = ref(0)
const tokenImage = ref('')
const errorMessage = ref('')

const { getAllTokens, getChainsForToken } = useTokenApi()
const { getBalances } = useBalanceApi()

onMounted(async () => {
  const tokenParam = route.query.token as string
  const chainParam = route.query.chain as string

  token.value = tokenParam
  chain.value = chainParam

  try {
    // Fetch all tokens to get the image
    const tokens = await getAllTokens()
    const chains = await getChainsForToken(tokenParam)
    const tokenData = tokens.find((t) => t.symbol === token.value)
    const chainData = chains.find((c) => c.name === chain.value)

    if (tokenData) {
      tokenImage.value = tokenData.imageDataUrl || ''
      withdrawalFee.value = tokenData.withdrawalFee || 0
      minWithdrawal.value = tokenData.minWithdrawal || 0
    }

    if (chainData) {
      chainFullName.value = chainData.fullName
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
  console.log(
    'Token:',
    token.value,
    'Chain:',
    chain.value,
    'Balance:',
    balance.value
  )
})
</script>
