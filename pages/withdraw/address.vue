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

      <UButton
        class="flex px-0 py-0 bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent text-white flex-row items-center justify-between w-full"
        :to="`/withdraw/chain?token=${token?.symbol}`"
      >
        <div class="flex flex-row items-center justify-center">
          <img
            :src="getChainIcon(chain?.name)"
            :alt="chain?.name"
            class="w-10 rounded-full h-10 mr-4"
          />
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ chain?.fullName }}</h3>
            <div class="flex justify-center">
              <p class="flex items-center gap-1 text-blue-600 text-sm">
                {{ $t('changeNetwork') }}
                <UIcon name="mingcute:right-line" class="text-[0.8rem]" />
              </p>
            </div>
          </div>
        </div>
        <div class="flex flex-col space-y-0.5 items-end justify-center">
          <p class="font-semibold text-white">
            {{ token?.withdrawalFee }} {{ token.symbol }}
          </p>
          <p class="text-[#9b9b9b] text-sm">{{ $t('fee') }}</p>
        </div>
      </UButton>

      <div class="space-y-6 mt-2 mb-2">
        <!-- Address input -->
        <div class="space-y-2">
          <div
            class="relative w-full rounded-[0.8rem] border-2 duration-200 transition-all"
            :class="addressInputClass"
          >
            <input
              v-model="toAddress"
              id="address"
              type="text"
              placeholder=" "
              class="peer w-full py-2.5 px-4 outline-none bg-transparent"
              @input="validateAddressInput"
            />
            <label
              for="address"
              class="absolute left-4 top-2.5 text-sm transition-all peer-placeholder-shown:top-2.5 peer-focus:left-3 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#9b9b9b] peer-focus:top-[-0.55rem] peer-focus:px-1 peer-focus:bg-[#1d1d1d] peer-focus:font-semibold peer-focus:text-xs peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:bg-[#1d1d1d] peer-[&:not(:placeholder-shown)]:left-3 peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:text-[#9b9b9b] peer-[&:not(:placeholder-shown)]:font-semibold"
            >
              {{ $t('address') }}
            </label>
          </div>
          <p v-if="addressError" class="text-red-500 px-4 text-sm">
            {{ addressError }}
          </p>
        </div>

        <!-- Amount input -->
        <div class="w-full space-y-6">
          <div class="space-y-2">
            <div
              class="relative w-full items-center justify-center rounded-[0.8rem] border-2 transition-all duration-200"
              :class="amountInputClass"
            >
              <input
                v-model="withdrawAmount"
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
                @click="withdrawAmount = balanceAvailable"
                class="absolute cursor-pointer right-4 top-1/2 -translate-y-1/2 px-0 py-0 text-sm bg-transparent font-bold text-blue-600 hover:text-blue-800 active:text-blue-800 hover:bg-transparent active:bg-transparent"
              >
                {{ $t('max') }}
              </UButton>
            </div>
            <p v-if="amountError" class="text-red-500 text-sm px-4">
              {{ amountError }}
            </p>
          </div>

          <input
            v-if="toggleComment"
            v-model="toAddress"
            type="text"
            placeholder="Address"
            class="w-full p-2.5 outline-none rounded-[0.8rem] border-2 border-[#2c2c2c] text-white transition-all duration-200 focus-within:border-blue-600"
          />
        </div>
      </div>

      <UButton
        v-if="!toggleComment && chain.name === 'TON'"
        @click="addComment"
        class="w-full cursor-pointer text-blue-600 bg-transparent hover:text-blue-800 active:text-blue-800 hover:bg-transparent active:bg-transaparent text-sm rounded-sm"
      >
        + {{ $t('addComment') }}
      </UButton>

      <p v-if="hasError" class="text-red-500 text-sm">{{ errorMessage }}</p>
    </section>

    <!-- Continue Button -->
    <button
      @click="confirmWithdraw"
      class="bottom-2 w-[calc(100%-2rem)] cursor-pointer fixed rounded-sm justify-center items-center bg-blue-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
      :disabled="!isValid"
      :class="{ 'opacity-50 cursor-not-allowed': !isValid }"
    >
      {{ $t('continue') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { validateAddress } from '@/utils/validators'
import { ref, computed } from 'vue'
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useWithdrawalStore } from '@/stores/useWithdrawalStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'

// ---------- STATE ----------
const toAddress = ref('')
const withdrawAmount = ref('')
const amountError = ref('')
const addressError = ref('')
const toggleComment = ref(false)

// ---------- STORES ----------
const route = useRoute()
const router = useRouter()
const withdrawalStore = useWithdrawalStore()
const balanceStore = useBalanceStore()
const tokenStore = useTokenStore()

const { withdrawalError, isLoadingList, isProcessing } = storeToRefs(withdrawalStore)
const { getTokenIcon, getChainIcon } = tokenStore
const { getBalanceItem, getAvailableBalance } = balanceStore

// ---------- DATA ----------
onMounted(() => {
  if(getAvailableBalance(token.value.symbol) <= token.value?.withdrawalFee)
    router.push({
      path: '/withdraw/not-enough-balance',
      query: {
        token: token.value?.symbol,
        chain: chain.value?.name,
      },
    }
)})
const chain = computed(() => {
  const key = String(route.params.chain || route.query.chain || '')
  return tokenStore.chainMap[key]
})

const token = computed(() => {
  const symbol = String(route.params.token || route.query.token || '')
  return tokenStore.getTokenBySymbol(symbol)
})

// ---------- METHODS ----------
const addComment = () => {
  toggleComment.value = !toggleComment.value
}

const confirmWithdraw = async () => {
  amountError.value = ''
  addressError.value = ''

  const isAddressValid = validateAddressInput()
  const isAmountValid = validateAmountInput()

  if (!token.value || !chain.value) {
    console.error('Missing required fields')
    return
  }

  if (!isAddressValid || !isAmountValid) {
    return
  }

  try {
    router.push({
      path: '/withdraw/confirm',
      query: {
        token: token.value.symbol,
        chain: chain.value.name,
        toAddress: toAddress.value,
        amount: withdrawAmount.value,
      },
    })
  } catch (error) {
    console.error('[Withdrawal] Failed to create withdrawal:', error)
  }
}

const validateAddressInput = () => {
  const address = toAddress.value.trim()

  if (!address) {
    addressError.value = 'Address is required'
    return false
  }

  if (!chain.value?.name) {
    addressError.value = 'Network not selected'
    return false
  }

  const isValid = validateAddress(address, chain.value.name)

  if (!isValid) {
    addressError.value = `Invalid ${chain.value.fullName || chain.value.name} address`
    return false
  }

  addressError.value = ''
  return true
}


const validateAmountInput = () => {
  const amount = Number(withdrawAmount.value)

  if (!withdrawAmount.value || isNaN(amount) || amount <= 0) {
    amountError.value = 'Amount must be greater than 0'
    return false
  }

  if(amount > balanceAvailable.value) {
    amountError.value = `Max. amount is ${balanceAvailable.value} ${token.value.symbol}`
    return false
  }

  if(amount <= token.value?.minWithdrawal) {
    amountError.value = `Min. amount is ${token.value?.minWithdrawal} ${token.value.symbol}`
    return false
  }

  amountError.value = ''

  return true
}

const isValid = computed(() => {
  const amount = Number(withdrawAmount.value)
  return (
    !!toAddress.value.trim() &&
    !isNaN(amount) &&
    amount > 0 &&
    !amountError.value &&
    !addressError.value
  )
})

// ---------- COMPUTED ----------
const isLoading = computed(() => isLoadingList.value || isProcessing.value)
const hasError = computed(() => !!withdrawalError.value)
const errorMessage = computed(() => withdrawalError.value || 'Unknown error')

const itemBalance = computed(() => {
  const balance = getBalanceItem(token.value.symbol)
  return `${balance?.available ?? 0} ${token.value.symbol}`
})

const balanceAvailable = computed(() => {
  if (!token.value) return 0
  return getAvailableBalance(token.value.symbol)
})

// ---------- UI CLASSES ----------
const addressInputClass = computed(() =>
  addressError.value ? 'border-red-500' : 'border-[#2c2c2c] focus-within:border-blue-600'
)
const amountInputClass = computed(() =>
  amountError.value ? 'border-red-500' : 'border-[#2c2c2c] focus-within:border-blue-600'
)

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
