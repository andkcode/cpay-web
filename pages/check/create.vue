<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">
    <!-- Error State -->
    <div v-if="hasError" class="text-red-500 text-center py-4">
      {{ errorMessage }}
    </div>

    <!-- Main Content -->
    <section class="w-full rounded-lg flex flex-col space-y-4">
      <!-- Header -->
      <UButton
        class="flex bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent px-0 py-0 text-white flex-row items-center justify-between w-full"
        to="/withdraw"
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
            ${{ balanceAvailable * token?.price }}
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
                type="number"
                placeholder=" "
                id="amount"
                class="peer w-full py-2.5 px-4 outline-none bg-transparent"
                @input="validateAmountInput"
              />
              <label
                for="amount"
                class="absolute left-4 top-2.5 text-sm transition-all peer-placeholder-shown:top-2.5 peer-focus:left-3 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#9b9b9b] peer-focus:top-[-0.55rem] peer-focus:px-1 peer-focus:bg-[#1d1d1d] peer-focus:font-semibold peer-focus:text-xs peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:bg-[#1d1d1d] peer-[&:not(:placeholder-shown)]:left-3 peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:text-[#9b9b9b] peer-[&:not(:placeholder-shown)]:font-semibold"
              >
                {{ $t('amountLower') }} {{ token.symbol }}
              </label>

              <!-- Max Button -->
              <UButton
                type="button"
                @click="setMaxAmount"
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

      <p v-if="hasError" class="text-red-500 text-sm">{{ errorMessage }}</p>
    </section>

    <!-- Continue Button -->
    <button
      @click="confirmCheck"
      class="bottom-2 w-[calc(100%-2rem)] cursor-pointer fixed rounded-sm justify-center items-center bg-blue-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
      :disabled="!isValid"
      :class="{ 'opacity-50 cursor-not-allowed': !isValid }"
    >
      {{ $t('continue') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useCheckStore } from '@/stores/useCheckStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'

// ---------- STATE ----------
const checkAmount = ref('')
const amountError = ref('')

// ---------- STORES ----------
const route = useRoute()
const router = useRouter()
const checkStore = useCheckStore()
const balanceStore = useBalanceStore()
const tokenStore = useTokenStore()

const { checksError } = storeToRefs(checkStore)
const { getTokenIcon } = tokenStore
const { getBalanceItem, getAvailableBalance } = balanceStore

const token = computed(() => {
  const symbol = String(route.params.token || route.query.token || '')
  return tokenStore.getTokenBySymbol(symbol)
})

const balanceAvailable = computed(() => {
  if (!token.value) return 0
  return getAvailableBalance(token.value.symbol)
})

const itemBalance = computed(() => {
  const balance = getBalanceItem(token.value.symbol)
  return `${balance?.available ?? 0} ${token.value.symbol}`
})

// ---------- INPUT VALIDATION ----------
const validateAmountInput = () => {
  const amount = Number(checkAmount.value)

  if (!checkAmount.value || isNaN(amount) || amount <= 0) {
    amountError.value = 'Amount must be greater than 0'
    return false
  }

  if(amount > balanceAvailable.value) {
    amountError.value = `Max. amount is ${balanceAvailable.value} ${token.value.symbol}`
    return false
  }

  if(amount < token.value?.minWithdrawal) {
    amountError.value = `Min. amount is ${token.value?.minWithdrawal} ${token.value.symbol}`
    return false
  }

  amountError.value = ''
  return true
}

const setMaxAmount = () => {
  checkAmount.value = balanceAvailable.value
  validateAmountInput()
}

// ---------- COMPUTED ----------
const isValid = computed(() => {
  const amount = Number(checkAmount.value)
  return !isNaN(amount) && amount > 0 && !amountError.value
})

const hasError = computed(() => !!checksError.value)
const errorMessage = computed(() => checksError.value || 'Unknown error')

// ---------- UI CLASSES ----------
const amountInputClass = computed(() =>
  amountError.value ? 'border-red-500' : 'border-[#2c2c2c] focus-within:border-blue-600'
)

// ---------- ACTIONS ----------
const confirmCheck = async () => {
  if (!isValid.value || !token.value) return

  try {
    await checkStore.createCheck({
      tokenSymbol: token.value.symbol,
      amount: Number(checkAmount.value),
    })
    router.push('/checks') // Redirect after success
  } catch (err) {
    console.error('Failed to create check:', err)
  }
}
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
