<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="hasError" class="text-red-500 text-center py-4">
      {{ errorMessage }}
    </div>

    <!-- Main Content -->
    <section v-else class="w-full rounded-lg flex flex-col space-y-4">
      <!-- Header -->
      <UButton
        class="flex bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent px-0 py-0 text-white flex-row items-center justify-between w-full"
        to="/check/choose"
      >
        <div class="flex flex-row items-start justify-center">
          <img
            :src="getTokenIcon(token?.symbol)"
            :alt="token?.symbol"
            class="w-10 rounded-full h-10 mr-4"
          />
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ token?.name }}</h3>
            <div class="flex justify-center">
              <p class="flex items-center gap-1 text-blue-600 text-sm">
                {{ $t('changeAsset') }}
                <UIcon name="mingcute:right-line" class="text-[0.8rem]" />
              </p>
            </div>
          </div>
        </div>
        <div class="flex flex-col space-y-1 items-end justify-center">
          <p class="font-semibold text-white">{{ itemBalance }}</p>
          <p class="text-[#9b9b9b] text-sm">
            ${{ (balanceAvailable * (token?.price || 0)).toFixed(2) }}
          </p>
        </div>
      </UButton>

      <div class="space-y-6 mt-2 mb-2">
        <!-- Amount input -->
        <div class="w-full space-y-6">
          <div class="space-y-2">
            <div
              class="relative w-full items-center justify-center rounded-[0.8rem] border-2 transition-all duration-200"
              :class="amountInputClass"
            >
              <input
                v-model="checkAmount"
                type="text"
                inputmode="decimal"
                placeholder=" "
                id="amount"
                class="peer w-full py-2.5 px-4 outline-none bg-transparent"
                @input="validateAmountAfterDot"
                @paste="validateAmountAfterDot"
              />
              <label
                for="amount"
                class="absolute left-4 top-2.5 text-sm transition-all peer-placeholder-shown:top-2.5 peer-focus:left-3 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#9b9b9b] peer-focus:top-[-0.55rem] peer-focus:px-1 peer-focus:bg-[#1d1d1d] peer-focus:font-semibold peer-focus:text-xs peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:bg-[#1d1d1d] peer-[&:not(:placeholder-shown)]:left-3 peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:text-[#9b9b9b] peer-[&:not(:placeholder-shown)]:font-semibold"
              >
                {{ $t('amountLower') }} {{ token?.symbol }}
              </label>

              <!-- Max Button -->
              <UButton
                type="button"
                @click="checkAmount = String(balanceAvailable)"
                class="absolute cursor-pointer right-4 top-1/2 -translate-y-1/2 px-0 py-0 text-sm bg-transparent font-bold text-blue-600 hover:text-blue-800 active:text-blue-800 hover:bg-transparent active:bg-transparent"
              >
                {{ $t('max') }}
              </UButton>
            </div>
            <p v-if="amountError" class="text-red-500 text-sm px-4">
              {{ amountError }}
            </p>
          </div>
        </div>
      </div>

      <p v-if="createError" class="text-red-500 text-sm">{{ createError }}</p>
    </section>

    <!-- Continue Button -->
    <button
      @click="confirmCheck"
      class="bottom-2 w-[calc(100%-2rem)] cursor-pointer fixed rounded-sm justify-center items-center bg-blue-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
      :disabled="isCreatingCheck"
    >
      {{ isCreatingCheck ? $t('creating') : $t('continue') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useCheckStore } from '@/stores/useCheckStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { useAuthStore } from '@/stores/useAuthStore'

// ---------- STATE ----------
const checkAmount = ref('')
const amountError = ref('')

// ---------- STORES ----------
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const checkStore = useCheckStore()
const balanceStore = useBalanceStore()
const tokenStore = useTokenStore()

// Extract reactive refs from store
const { isCreating: isCreatingCheck, createError } = storeToRefs(checkStore)
const { getTokenIcon } = tokenStore
const { getBalanceItem, getAvailableBalance } = balanceStore

// ---------- COMPUTED ----------
const token = computed(() => {
  const symbol = String(route.params.token || route.query.token || '')
  return tokenStore.getTokenBySymbol(symbol)
})

const isLoading = computed(() => {
  // Add any additional loading states if needed
  return false
})

const hasError = computed(() => {
  return !token.value
})

const errorMessage = computed(() => {
  if (!token.value) return 'Invalid token selected'
  return createError.value || 'Unknown error'
})

const itemBalance = computed(() => {
  if (!token.value) return '0'
  const balance = getBalanceItem(token.value.symbol)
  return `${balance?.available ?? 0} ${token.value.symbol}`
})

const balanceAvailable = computed(() => {
  if (!token.value) return 0
  return getAvailableBalance(token.value.symbol)
})

const isValid = computed(() => {
  const amount = Number(checkAmount.value)
  return (
    token.value &&
    !isNaN(amount) &&
    amount > 0 &&
    !amountError.value &&
    !isCreatingCheck.value
  )
})

const amountInputClass = computed(() =>
  amountError.value ? 'border-red-500' : 'border-[#2c2c2c] focus-within:border-blue-600'
)

// ---------- METHODS ----------
const validateAmountInput = () => {
  const value = checkAmount.value

  // Check total length of the input (excluding decimal point)
  const digitsOnly = value.replace('.', '')
  if (digitsOnly.length > 19) {
    amountError.value = 'Amount cannot exceed 19 digits'
    checkAmount.value = value.slice(0, -1) // Remove last character
    return false
  }

  const amount = Number(value)

  if (!value || isNaN(amount) || amount <= 0) {
    amountError.value = 'Amount must be greater than 0'
    return false
  }

  if (!token.value) {
    amountError.value = 'Invalid token'
    return false
  }

  if (amount > balanceAvailable.value) {
    amountError.value = `Max. amount is ${balanceAvailable.value} ${token.value.symbol}`
    return false
  }

  if (token.value.minCheck && amount < token.value.minCheck) {
    amountError.value = `Min. amount is ${token.value.minWithdrawal} ${token.value.symbol}`
    return false
  }

  amountError.value = ''
  return true
}

const confirmCheck = async () => {
  // Clear previous errors
  amountError.value = ''
  
  // Validate inputs
  const isAmountValid = validateAmountInput()

  if (!token.value) {
    amountError.value = 'Invalid token selected'
    return
  }

  if (!isAmountValid) {
    return
  }

  try {
    router.push({
      path: '/check/confirm',
      query: {
        token: token.value.symbol,
        amount: checkAmount.value,
      },
    })
  } catch (error) {
    console.error('[CheckCreate] Failed to create check:', error)
    amountError.value = createError.value || 'Failed to create check'
  }
}

// ---------- LIFECYCLE ----------
onMounted(() => {
  checkStore.createError = null
})
</script>

<style scoped>
input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type='number'] {
  -moz-appearance: textfield;
}
</style>