<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="hasError" class="text-red-500 text-center py-4">
      {{ $t(errorMessage || 'somethingWentWrong') }}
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
            :src="tokenImage"
            :alt="tokenImage"
            class="w-10 rounded-full h-10 mr-4"
          />
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ tokenName }}</h3>
            <div class="flex justify-center">
              <p class="flex items-center gap-1 text-blue-600 text-sm">
                {{ $t('changeAsset') }}
                <UIcon name="mingcute:right-line" class="text-[0.8rem]" />
              </p>
            </div>
          </div>
        </div>
        <div class="flex flex-col space-y-1 items-end justify-center">
          <p class="font-semibold text-white">{{ balance }} {{ tokenSymbol }}</p>
          <p class="text-[#9b9b9b] text-sm">
            ${{ formatBalance(balance * tokenPrice) }}
          </p>
        </div>
      </UButton>

      <UButton
        class="flex px-0 py-0 bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent text-white flex-row items-center justify-between w-full"
        :to="`/withdraw/chain?token=${tokenSymbol}`"
      >
        <div class="flex flex-row items-center justify-center">
          <img
            :src="chainImage"
            :alt="chainImage"
            class="w-10 rounded-full h-10 mr-4"
          />
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ chainFullName }}</h3>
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
            {{ withdrawalFee }} {{ tokenSymbol }}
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
              />
              <label
                for="amount"
                class="absolute left-4 top-2.5 text-sm transition-all peer-placeholder-shown:top-2.5 peer-focus:left-3 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#9b9b9b] peer-focus:top-[-0.55rem] peer-focus:px-1 peer-focus:bg-[#1d1d1d] peer-focus:font-semibold peer-focus:text-xs peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:bg-[#1d1d1d] peer-[&:not(:placeholder-shown)]:left-3 peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:text-[#9b9b9b] peer-[&:not(:placeholder-shown)]:font-semibold"
              >
                {{ $t('amountLower') }} {{ tokenSymbol }}
              </label>

              <UButton
                type="button"
                @click="withdrawAmount = balance.toString()"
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
            v-model="toAddress"
            v-if="toggleComment"
            type="text"
            placeholder="Address"
            class="w-full p-2.5 outline-none rounded-[0.8rem] border-2 border-[#2c2c2c] text-white transition-all duration-200 focus-within:border-blue-600"
          />
        </div>
      </div>

      <UButton
        @click="addComment"
        v-if="!toggleComment && chainSymbol === 'TON'"
        class="w-full cursor-pointer text-blue-600 bg-transparent hover:text-blue-800 active:text-blue-800 hover:bg-transparent active:bg-transaparent text-sm rounded-sm"
      >
        + {{ $t('addComment') }}
      </UButton>

      <p v-if="errorMessage" class="text-red-500 text-sm">{{ errorMessage }}</p>
    </section>

    <button
      @click="confirmWithdrawal"
      class="bottom-2 w-[calc(100%-2rem)] cursor-pointer fixed rounded-sm justify-center items-center bg-blue-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
      :disabled="!isValid"
      :class="{ 'opacity-50 cursor-not-allowed': !isValid }"
    >
      {{ $t('continue') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Spinner from '@/components/Spinner.vue'
import { validateAddress } from '@/utils/validators'
import { useWithdrawalApi } from '~/composables/useWithdrawalApi'
import { useTokenApi } from '~/composables/useTokenApi'
import { useBalanceApi } from '~/composables/useBalanceApi'

const route = useRoute()
const router = useRouter()

// Pinia composables
const { getAllTokens, getChainsForToken } = useTokenApi()
const { getBalances } = useBalanceApi()
const { createWithdrawal, isLoading, errorMessage, hasError } = useWithdrawalApi()

// local state
const tokenSymbol = ref('')
const chainSymbol = ref('')
const withdrawAmount = ref('')
const toAddress = ref('')
const toggleComment = ref(false)
const amountError = ref('')
const addressError = ref('')

// derived data
const tokenName = ref('')
const tokenPrice = ref(0)
const tokenImage = ref('')
const chainImage = ref('')
const chainFullName = ref('')
const withdrawalFee = ref(0)
const balance = ref(0)
const minWithdrawal = ref(0)

const formatBalance = (value: number, maxDecimals = 8): string => {
  const [int, dec] = value.toString().split('.')
  const formatted = Number(int).toLocaleString('en-US')
  if (!dec || Number(dec) === 0) return formatted
  return formatted + '.' + dec.slice(0, maxDecimals)
}

const isValid = computed(() => {
  return (
    withdrawAmount.value &&
    toAddress.value &&
    !amountError.value &&
    !addressError.value &&
    Number(withdrawAmount.value) > 0
  )
})

const validateAddressInput = () => {
  if (!toAddress.value) {
    addressError.value = `${$t('addressIsRequired')}`
    return
  }
  if (!validateAddress(toAddress.value, chainSymbol.value)) {
    addressError.value = `${$t('wrongAddressFormat')}`
    return
  }
  addressError.value = ''
}

const addComment = () => {
  toggleComment.value = !toggleComment.value
}

const validateAmount = () => {
  const amount = Number(withdrawAmount.value)
  if (isNaN(amount)) {
    amountError.value = 'Please enter a valid number'
    return
  }
  if (amount < minWithdrawal.value) {
    amountError.value = `${$t('minAmount')} ${minWithdrawal.value} ${tokenSymbol.value}`
    return
  }
  if (amount > balance.value) {
    amountError.value = `${$t('maxAmount')} ${formatBalance(balance.value - withdrawalFee.value)} ${tokenSymbol.value}`
    return
  }
  amountError.value = ''
}

const confirmWithdrawal = () => {
  router.push({
    path: '/withdraw/confirm',
    query: {
      token: tokenSymbol.value,
      chain: chainSymbol.value,
      amount: withdrawAmount.value,
      address: toAddress.value,
    },
  })
}

onMounted(async () => {
  tokenSymbol.value = route.query.token as string
  chainSymbol.value = route.query.chain as string

  if (!tokenSymbol.value || !chainSymbol.value) {
    router.push('/withdraw')
    return
  }

  await getAllTokens()
  const chains = await getChainsForToken(tokenSymbol.value)
  const balanceRes = await getBalances()

  // Инициализация данных
  const storeTokens = (await useTokenApi()).tokens.value
  const tokenData = storeTokens.find((t) => t.symbol === tokenSymbol.value)
  const chainData = chains.find((c) => c.name === chainSymbol.value)

  if (tokenData) {
    tokenName.value = tokenData.name
    tokenPrice.value = tokenData.price
    withdrawalFee.value = tokenData.withdrawalFee
    minWithdrawal.value = tokenData.minWithdrawal
    tokenImage.value = tokenData.imageDataUrl || ''
  }

  if (chainData) {
    chainFullName.value = chainData.fullName
    chainImage.value = chainData.imageDataUrl || ''
  }

  if (balanceRes.success) {
    balance.value = balanceRes.data.available[tokenSymbol.value] || 0
  }

  // Telegram integration
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => {
      router.push(`/withdraw/chain?token=${tokenSymbol.value}`)
    })
  }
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
