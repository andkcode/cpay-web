<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">
    <!-- Loading State -->
    <div v-if="isLoadingData" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="displayError" class="text-red-500 text-center py-4">
      {{ $t(displayError || 'somethingWentWrong') }}
    </div>

    <!-- Main Content -->
    <section v-else class="w-full rounded-lg flex flex-col space-y-4">
      <!-- Token Header -->
      <UButton
        class="flex bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent px-0 py-0 text-white flex-row items-center justify-between w-full"
        to="/withdraw"
      >
        <div class="flex flex-row items-start justify-center">
          <img
            :src="tokenImage"
            :alt="selectedToken?.symbol"
            class="w-10 rounded-full h-10 mr-4"
            @error="handleTokenImageError"
          />
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ selectedToken?.name }}</h3>
            <div class="flex justify-center">
              <p class="flex items-center gap-1 text-blue-600 text-sm">
                {{ $t('changeAsset') }}
                <UIcon name="mingcute:right-line" class="text-[0.8rem]" />
              </p>
            </div>
          </div>
        </div>
        <div class="flex flex-col space-y-1 items-end justify-center">
          <p class="font-semibold text-white">{{ formatBalance(availableBalance) }} {{ selectedToken?.symbol }}</p>
          <p class="text-[#9b9b9b] text-sm">
            ${{ formatBalance(availableBalance * tokenPrice) }}
          </p>
        </div>
      </UButton>

      <!-- Chain Header -->
      <UButton
        class="flex px-0 py-0 bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent text-white flex-row items-center justify-between w-full"
        :to="`/withdraw/chain?token=${tokenSymbol}`"
      >
        <div class="flex flex-row items-center justify-center">
          <img
            :src="chainImage"
            :alt="selectedChain?.name"
            class="w-10 rounded-full h-10 mr-4"
            @error="handleChainImageError"
          />
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ selectedChain?.fullName }}</h3>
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
            {{ formatBalance(withdrawalFee) }} {{ selectedToken?.symbol }}
          </p>
          <p class="text-[#9b9b9b] text-sm">{{ $t('fee') }}</p>
        </div>
      </UButton>

      <div class="space-y-6 mt-2 mb-2">
        <!-- Address input -->
        <div class="space-y-2">
          <div
            class="relative w-full rounded-[0.8rem] border-2 duration-200 transition-all"
            :class="
              addressError
                ? 'border-red-500'
                : 'border-[#2c2c2c] focus-within:border-blue-600'
            "
          >
            <input
              v-model="toAddress"
              id="address"
              type="text"
              placeholder=" "
              class="peer w-full py-2.5 px-4 outline-none bg-transparent"
              @input="validateAddressInput"
              @blur="validateAddressInput"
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
              :class="
                amountError
                  ? 'border-red-500'
                  : 'border-[#2c2c2c] focus-within:border-blue-600'
              "
            >
              <input
                v-model="withdrawAmount"
                type="number"
                placeholder=" "
                id="amount"
                class="peer w-full py-2.5 px-4 outline-none bg-transparent"
                @input="validateAmount"
                @blur="validateAmount"
              />
              <label
                for="amount"
                class="absolute left-4 top-2.5 text-sm transition-all peer-placeholder-shown:top-2.5 peer-focus:left-3 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#9b9b9b] peer-focus:top-[-0.55rem] peer-focus:px-1 peer-focus:bg-[#1d1d1d] peer-focus:font-semibold peer-focus:text-xs peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:bg-[#1d1d1d] peer-[&:not(:placeholder-shown)]:left-3 peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:text-[#9b9b9b] peer-[&:not(:placeholder-shown)]:font-semibold"
              >
                {{ $t('amountLower') }} {{ selectedToken?.symbol }}
              </label>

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

          <input
            v-model="commentText"
            v-if="toggleComment"
            type="text"
            :placeholder="$t('comment')"
            class="w-full p-2.5 outline-none rounded-[0.8rem] border-2 border-[#2c2c2c] text-white transition-all duration-200 focus-within:border-blue-600"
          />
        </div>
      </div>

      <UButton
        @click="addComment"
        v-if="!toggleComment && chainSymbol === 'TON'"
        class="w-full cursor-pointer text-blue-600 bg-transparent hover:text-blue-800 active:text-blue-800 hover:bg-transparent active:bg-transparent text-sm rounded-sm"
      >
        + {{ $t('addComment') }}
      </UButton>

      <p v-if="validationError" class="text-red-500 text-sm">{{ validationError }}</p>
    </section>

    <button
      @click="confirmWithdrawal"
      class="bottom-2 w-[calc(100%-2rem)] cursor-pointer fixed rounded-sm justify-center items-center bg-blue-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
      :disabled="!isFormValid || isSubmitting"
      :class="{ 'opacity-50 cursor-not-allowed': !isFormValid || isSubmitting }"
    >
      {{ isSubmitting ? $t('validating') : $t('continue') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import { useWithdrawalApi } from '@/composables/useWithdrawalApi'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { storeToRefs } from 'pinia'
import { validateAddress } from '@/utils/validators'
import Spinner from '@/components/Spinner.vue'
import type { Token, Chain } from '@/stores/useTokenStore'

// ===========================
// SETUP & INITIALIZATION
// ===========================

const route = useRoute()
const router = useRouter()

// API & Store
const { getTokenBySymbol } = useTokenApi()
const { getChainsForToken, store: withdrawalStore } = useWithdrawalApi()
const balanceStore = useBalanceStore()
const { isLoadingChains } = storeToRefs(withdrawalStore)

// ===========================
// LOCAL STATE
// ===========================

const tokenSymbol = ref('')
const chainSymbol = ref('')
const selectedToken = ref<Token | null>(null)
const selectedChain = ref<Chain | null>(null)

const withdrawAmount = ref('')
const toAddress = ref('')
const commentText = ref('')
const toggleComment = ref(false)

const amountError = ref('')
const addressError = ref('')
const validationError = ref('')

const isSubmitting = ref(false)
const initialLoadComplete = ref(false)

// ===========================
// COMPUTED PROPERTIES
// ===========================

const isLoadingData = computed(() => 
  isLoadingChains.value && !initialLoadComplete.value
)

const displayError = computed(() => {
  if (!selectedToken.value) return `Token ${tokenSymbol.value} not found`
  if (!selectedChain.value) return `Network ${chainSymbol.value} not available`
  return null
})

const availableBalance = computed(() => 
  balanceStore.getAvailableBalance(tokenSymbol.value)
)

const tokenPrice = computed(() => selectedToken.value?.price || 0)
const withdrawalFee = computed(() => selectedToken.value?.withdrawalFee || 0)
const minWithdrawal = computed(() => selectedToken.value?.minWithdrawal || 0)

const tokenImage = computed(() => {
  if (!selectedToken.value) return ''
  const token = selectedToken.value
  if (token.imageBase64 && token.imageType) {
    return `data:${token.imageType};base64,${token.imageBase64}`
  }
  return token.imageDataUrl || token.icon || ''
})

const chainImage = computed(() => {
  if (!selectedChain.value) return ''
  const chain = selectedChain.value
  if (chain.imageBase64 && chain.imageType) {
    return `data:${chain.imageType};base64,${chain.imageBase64}`
  }
  return chain.imageDataUrl || ''
})

const isFormValid = computed(() => {
  return (
    withdrawAmount.value &&
    toAddress.value &&
    !amountError.value &&
    !addressError.value &&
    Number(withdrawAmount.value) > 0
  )
})

// ===========================
// METHODS
// ===========================

const formatBalance = (value: number, maxDecimals = 8): string => {
  if (!value || isNaN(value)) return '0'
  const [int, dec] = value.toString().split('.')
  const formatted = Number(int).toLocaleString('en-US')
  if (!dec || Number(dec) === 0) return formatted
  const trimmed = dec.slice(0, maxDecimals).replace(/0+$/, '')
  return trimmed ? formatted + '.' + trimmed : formatted
}

const handleTokenImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  target.src = `https://via.placeholder.com/40/333/fff?text=${tokenSymbol.value}`
}

const handleChainImageError = (event: Event) => {
  const target = event.target as HTMLImageElement
  target.src = `https://via.placeholder.com/40/333/fff?text=${chainSymbol.value}`
}

const validateAddressInput = () => {
  if (!toAddress.value) {
    addressError.value = 'Address is required'
    return false
  }
  
  if (!validateAddress(toAddress.value, chainSymbol.value)) {
    addressError.value = 'Invalid address format for this network'
    return false
  }
  
  addressError.value = ''
  return true
}

const validateAmount = () => {
  const amount = Number(withdrawAmount.value)
  
  if (!withdrawAmount.value || isNaN(amount)) {
    amountError.value = 'Please enter a valid number'
    return false
  }
  
  if (amount <= 0) {
    amountError.value = 'Amount must be greater than 0'
    return false
  }
  
  if (amount < minWithdrawal.value) {
    amountError.value = `Minimum withdrawal is ${formatBalance(minWithdrawal.value)} ${tokenSymbol.value}`
    return false
  }
  
  const totalAmount = amount + withdrawalFee.value
  if (totalAmount > availableBalance.value) {
    amountError.value = `Insufficient balance (including fee: ${formatBalance(withdrawalFee.value)} ${tokenSymbol.value})`
    return false
  }
  
  amountError.value = ''
  return true
}

const setMaxAmount = () => {
  const maxAfterFee = Math.max(0, availableBalance.value - withdrawalFee.value)
  withdrawAmount.value = maxAfterFee.toString()
  validateAmount()
}

const addComment = () => {
  toggleComment.value = !toggleComment.value
}

const loadData = async () => {
  try {
    tokenSymbol.value = route.query.token as string
    chainSymbol.value = route.query.chain as string

    if (!tokenSymbol.value || !chainSymbol.value) {
      router.push('/withdraw')
      return
    }

    // Find token
    const token = getTokenBySymbol(tokenSymbol.value)
    if (!token) {
      throw new Error(`Token ${tokenSymbol.value} not found`)
    }
    selectedToken.value = token

    // Fetch balance
    await balanceStore.fetchBalances()

    // Get chains
    const chains = await getChainsForToken(tokenSymbol.value)
    const chain = chains.find(c => c.name === chainSymbol.value)
    
    if (!chain) {
      throw new Error(`Network ${chainSymbol.value} not available`)
    }
    selectedChain.value = chain

  } catch (error: any) {
    console.error('[WithdrawAddress] Load error:', error)
    validationError.value = error.message || 'Failed to load withdrawal data'
  } finally {
    initialLoadComplete.value = true
  }
}

const confirmWithdrawal = () => {
  // Validate all fields
  const isAddressValid = validateAddressInput()
  const isAmountValid = validateAmount()

  if (!isAddressValid || !isAmountValid) {
    validationError.value = 'Please fix the errors above'
    return
  }

  // Navigate to confirmation page
  router.push({
    path: '/withdraw/confirm',
    query: {
      token: tokenSymbol.value,
      chain: chainSymbol.value,
      amount: withdrawAmount.value,
      address: toAddress.value.trim(),
      ...(commentText.value && { comment: commentText.value })
    }
  })
}

// ===========================
// LIFECYCLE HOOKS
// ===========================

onMounted(async () => {
  await loadData()

  // Telegram WebApp integration
  if (process.client && window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => {
      router.push(`/withdraw/chain?token=${tokenSymbol.value}`)
    })
  }
})

// Declare global types
declare global {
  interface Window {
    Telegram?: any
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