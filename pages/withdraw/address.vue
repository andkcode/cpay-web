<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-[#9b9b9b]">Loading details...</span>
    </div>

    <!-- Error State -->
    <div v-else-if="errorMessage" class="text-red-500 text-center py-4">{{ errorMessage }}</div>

    <!-- Main Content -->
    <section v-else class="w-full rounded-lg flex flex-col space-y-4">
      <!-- Header -->
      <UButton class="flex bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent px-0 py-0 text-white flex-row items-center justify-between w-full" to="/withdraw">
        <div class="flex flex-row items-start justify-center">
            <img :src="tokenImage" :alt="tokenImage" class="w-10 rounded-full h-10 mr-4"/>
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ name }}</h3>
            <div class="flex justify-center">
              <p class="flex items-center gap-1 text-blue-600 text-sm">
                Change asset
              <UIcon name="mingcute:right-line" class="text-[0.8rem]" />
              </p>
            </div>
          </div>
        </div>
        <div class="flex flex-col space-y-0.5 items-end justify-center">
          <p class="font-semibold text-white">{{ balance }} {{ token }} </p>
          <p class="text-[#9b9b9b] text-sm">  ${{ formatBalance(balance * tokenPrice) }}</p>
        </div>
      </UButton>

      <UButton class="flex px-0 py-0 bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent text-white flex-row items-center justify-between w-full" :to="`/withdraw/chain?token=${token}`">
        <div class="flex flex-row items-center justify-center">
            <img :src="chainImage" :alt="chainImage" class="w-10 rounded-full h-10 mr-4"/>
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ chainFullName }}</h3>
              <div class="flex justify-center">
              <p class="flex items-center gap-1 text-blue-600 text-sm">
                Change network
              <UIcon name="mingcute:right-line" class="text-[0.8rem]" />
              </p>
            </div>
          </div>
        </div>
        <div class="flex flex-col space-y-0.5 items-end justify-center">
          <p class="font-semibold text-white">{{ withdrawalFee }} {{ token }} </p>
          <p class="text-[#9b9b9b] text-sm">Fee</p>
        </div>
      </UButton>

      <div class="space-y-6 mt-2 mb-2">
        <div class="relative rounded-[0.8rem] border-2 border-[#2c2c2c] text-white transition-all duration-200 focus-within:border-blue-600">
        <!-- Address input -->
          <input
            v-model="toAddress"
            id="address"
            type="text"
            placeholder=" "
            class="peer w-full py-2.5 px-4 outline-none"
          />
          <label
          for="address"
          class="absolute left-4 top-2.5 text-sm transition-all 
                peer-placeholder-shown:top-2.5 peer-focus:left-3 peer-placeholder-shown:text-base 
                peer-placeholder-shown:text-[#9b9b9b]
                peer-focus:top-[-0.55rem] peer-focus:px-1 peer-focus:bg-[#1d1d1d] peer-focus:font-semibold peer-focus:text-xs
                peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:left-3 peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:text-[#9b9b9b] peer-[&:not(:placeholder-shown)]:font-semibold"
        >
          Address
        </label>
        </div>

        <!-- Amount input with button -->
        <div class=" w-full space-y-6">
          <div class="relative w-full items-center justify-center rounded-[0.8rem] border-2 border-[#2c2c2c] text-white transition-all duration-200 focus-within:border-blue-600">

          <input
            v-model="withdrawAmount"
            type="text"
            placeholder=" "
            id="amount"
            class="peer w-full py-2.5 px-4 outline-none"
            :class="{ 'border-red-500' : amountError }"
            @input="validateAmount"
          />

          <label
          for="amount"
          class="absolute left-4 top-2.5 text-sm transition-all 
                peer-placeholder-shown:top-2.5 peer-focus:left-3 peer-placeholder-shown:text-base 
                peer-placeholder-shown:text-[#9b9b9b]
                peer-focus:top-[-0.55rem] peer-focus:px-1 peer-focus:bg-[#1d1d1d] peer-focus:font-semibold peer-focus:text-xs
                peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:left-3 peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:text-[#9b9b9b] peer-[&:not(:placeholder-shown)]:font-semibold"
          >
          Amount {{ token }}
          </label>

          <!-- Max Button inside input -->
          <UButton
            type="button"
            @click="withdrawAmount = balance.toString()"
            class="absolute cursor-pointer right-4 top-1/2 -translate-y-1/2 px-0 py-0 text-sm bg-transparent font-bold text-blue-600 hover:text-blue-800 active:text-blue-800 hover:bg-transparent active:bg-transparent"
          >
            Max
          </UButton>
          </div>

          <input
            v-model="toAddress"
            v-if="toggleComment"
            type="text"
            placeholder="Address"
            class="w-full p-2.5 outline-none rounded-[0.8rem] border-2 border-[#2c2c2c] text-white transition-all duration-200 focus-within:border-blue-600"
          /> 
        </div>
        <!-- Error -->
        <p v-if="amountError" class="text-red-500 text-xs">{{ amountError }}</p>
      </div>

        <UButton @click="addComment" v-if="!toggleComment && chain === 'TON'" class="w-full cursor-pointer text-blue-600 bg-transparent hover:text-blue-800 active:text-blue-800 hover:bg-transparent active:bg-transaparent text-sm rounded-sm">
            + Add comment
        </UButton>

      <!-- Messages -->
      <p v-if="errorMessage" class="text-red-500 text-sm">{{ errorMessage }}</p>
      <p v-if="successMessage" class="text-green-500 text-sm">{{ successMessage }}</p>
    </section>
          <button
        @click="submitWithdrawal"
        class="bottom-2 w-[calc(100%-2rem)] fixed rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
        :disabled="!isValid"
        :class="{ 'opacity-50 cursor-not-allowed': !isValid }"
      >
        Withdraw
      </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWithdrawalApi } from '~/composables/useWithdrawalApi'
import { useTokenApi } from '~/composables/useTokenApi'
import { useBalanceApi } from '~/composables/useBalanceApi'
import Spinner from '~/components/Spinner.vue'

const route = useRoute()
const router = useRouter()
const { createWithdrawal } = useWithdrawalApi()
const { getAllTokens, getChainsForToken } = useTokenApi()
const { getBalances } = useBalanceApi()


const token = ref('')
const name = ref('')
const tokenPrice = ref(0)
const chain = ref('')
const chainFullName = ref('')
const tokenImage = ref('')
const chainImage = ref('')
const withdrawAmount = ref('')
const minWithdrawal = ref(0)
const withdrawalFee = ref(0)
const toAddress = ref('')
const toggleComment = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const balance = ref(0)
const amountError = ref('')
const loading = ref(true)

const formatTwoDigits = (num: number) => {
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatBalance(value: number, maxDecimals = 8): string {
  const [integer, decimal] = value.toString().split(".");
  const formattedInteger = Number(integer).toLocaleString("en-US");

  if (!decimal || Number(decimal) === 0) return formattedInteger;
  return formattedInteger + "." + decimal.slice(0, maxDecimals);
}


  declare global {
  interface Window {
    Telegram: any
  }
}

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

const addComment = () => {
  toggleComment.value = !toggleComment.value
}

onMounted(async () => {
  loading.value = true
  token.value = route.query.token as string
  chain.value = route.query.chain as string

  if (!token.value || !chain.value) {
    router.push('/withdraw')
    return
  }

  try {
    // --- 1. Load token data (price included) ---
    const tokens = await getAllTokens()
    const tokenData = tokens.find(t => t.symbol === token.value)
    const chains = await getChainsForToken(token.value)
    const chainData = chains.find(c => c.name === chain.value)

    if (tokenData) {
      // ✅ Set token price from API
      tokenPrice.value = tokenData.price || 0

      if (tokenData?.imageBase64 && tokenData?.imageType) {
        tokenImage.value = `data:${tokenData.imageType};base64,${tokenData.imageBase64}`
      } else {
        tokenImage.value = tokenData?.imageDataUrl || ''
      }

      withdrawalFee.value = tokenData?.withdrawalFee || 0
      minWithdrawal.value = tokenData?.minWithdrawal || 0
      name.value = tokenData?.name || ''
    }

    // --- 2. Load chain image ---
    if (chainData) {

      if(chainData?.imageBase64 && chainData?.imageType) {
        chainImage.value = `data:${chainData.imageType};base64,${chainData.imageBase64}`
      } else {
        chainImage.value = chainData?.imageDataUrl || ''
      }

      chainFullName.value = chainData?.fullName || ''
    }

    // --- 3. Balances ---
    const balanceRes = await getBalances()
    if (balanceRes.status === 'success') {
      balance.value = balanceRes.data.available[token.value] || 0
    } else {
      errorMessage.value = 'Failed to fetch balances'
    }
  } catch (err) {
    errorMessage.value = 'Failed to fetch data'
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
      router.push(`/withdraw/chain?token=${token}`)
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