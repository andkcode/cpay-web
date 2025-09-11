<template>
  <div class="flex flex-col mx-auto items-center justify-center w-full max-w-md p-4">
    <!-- <BackButton /> -->

    <section class="w-full p-4 rounded-lg flex flex-col gap-4">
      <!-- Header -->
      <div class="border-b border-gray-700 pb-4">
        <h3 class="text-white font-bold">Withdraw {{ token }}</h3>
        <p class="text-gray-400 text-sm mt-1">Chain: {{ chain }}</p>
      </div>

      <!-- Balance Info -->
      <div class="flex justify-between text-sm">
        <span class="text-gray-400">Available Balance:</span>
        <span class="text-white">{{ balance }} {{ token }}</span>
      </div>

      <!-- Amount Input -->
      <div class="flex flex-col gap-1">
        <input
          v-model="withdrawAmount"
          type="text"
          placeholder="Amount to withdraw"
          class="w-full p-3 rounded border-b border-gray-600 text-white"
          :class="{ 'border-red-500': amountError }"
          @input="validateAmount"
        />
        <p v-if="amountError" class="text-red-500 text-xs">{{ amountError }}</p>
      </div>

      <!-- Address Input -->
      <div class="flex flex-col gap-1">
        <input
          v-model="toAddress"
          type="text"
          placeholder="Destination address"
          class="w-full p-3 rounded border-b border-gray-600 text-white"
        />
      </div>

      <!-- Submit Button -->
      <button
        @click="submitWithdrawal"
        class="w-full p-3 bg-blue-600 hover:bg-blue-700 rounded text-white font-bold transition-colors"
        :disabled="!isValid"
        :class="{ 'opacity-50 cursor-not-allowed': !isValid }"
      >
        Withdraw
      </button>

      <!-- Messages -->
      <p v-if="errorMessage" class="text-red-500 text-sm">{{ errorMessage }}</p>
      <p v-if="successMessage" class="text-green-500 text-sm">{{ successMessage }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWithdrawalApi } from '~/composables/useWithdrawalApi'
import { useTokenApi } from '~/composables/useTokenApi'
import { useBalanceApi } from '~/composables/useBalanceApi'

const route = useRoute()
const router = useRouter()
const { createWithdrawal } = useWithdrawalApi()
const { getAllTokens } = useTokenApi()
const { getBalances } = useBalanceApi()


const token = ref('')
const chain = ref('')
const withdrawAmount = ref('')
const minWithdrawal = ref(0)
const withdrawalFee = ref(0)
const toAddress = ref('')
const errorMessage = ref('')
const successMessage = ref('')
const balance = ref(0)
const amountError = ref('')

// Validation computed property
const isValid = computed(() => {
  return withdrawAmount.value &&
    toAddress.value &&
    !amountError.value &&
    Number(withdrawAmount.value) > 0
})

// Amount validation
const validateAmount = () => {
  const amount = Number(withdrawAmount.value)
  
  if (isNaN(amount)) {
    amountError.value = 'Please enter a valid number'
    return
  }
  
  if (amount <= 0) {
    amountError.value = 'Amount must be greater than 0'
    return
  }
  
  if (amount > balance.value) {
    amountError.value = 'Insufficient balance'
    return
  }
  
  amountError.value = ''
}

onMounted(async () => {
  token.value = route.query.token as string
  chain.value = route.query.chain as string

    if (!token.value || !chain.value) {
    router.push('/withdraw')
    return
  }

  try {
    // Fetch all tokens to get the image
    const tokens = await getAllTokens()
    const tokenData = tokens.find(t => t.symbol === token.value)

    if (tokenData) {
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

    if(balance.value < minWithdrawal.value + withdrawalFee.value){
    router.push({
      path: '/withdraw/not-enough-balance',
      query: {
        token: token.value,
        chain: chain.value
        }
      })
    }
})

async function submitWithdrawal() {
  if (!isValid.value) return

  try {
    const res = await createWithdrawal(
      token.value,
      chain.value,
      withdrawAmount.value,
      toAddress.value
    )

    if (res.status === 'success') {
      successMessage.value = 'Withdrawal submitted successfully!'
      errorMessage.value = ''
      // Reset form
      withdrawAmount.value = ''
      toAddress.value = ''
    } else {
      errorMessage.value = res.message || 'Withdrawal failed'
      successMessage.value = ''
    }
  } catch (err) {
    errorMessage.value = 'An error occurred during withdrawal'
    successMessage.value = ''
  }
}
</script>