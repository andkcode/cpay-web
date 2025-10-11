<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">
    <!-- Loading State -->
    <div
      v-if="loading"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="errorMessage" class="text-red-500 text-center py-4">
      {{ errorMessage }}
    </div>

    <!-- Confirmation Content -->
    <section v-else class="w-full rounded-lg flex flex-col space-y-4">
      <!-- Total Amount -->
      <div class="flex flex-row items-center space-x-3 relative">
        <img :src="tokenImage" alt="token" class="w-10 h-10 rounded-full" />
        <div class="">
          <p class="text-sm text-[#9b9b9b]">{{ $t('totalAmount') }}</p>
          <p class="font-semibold">
            {{ formatBalance(totalAmount) }} {{ token }} (${{
              formatBalance(totalAmount * tokenPrice)
            }})
          </p>
        </div>
        <div
          class="absolute left-[1.1rem] top-14 bg-[#2c2c2c] w-1 h-14 rounded"
        ></div>
        <div
          class="absolute left-[1.7rem] top-[6.25rem] rotate-90 bg-[#2c2c2c] w-1 h-5 rounded"
        ></div>
      </div>
      <!-- Fee -->
      <div class="flex relative justify-between items-center pl-15 pt-4">
        <div>
          <p class="text-sm text-[#9b9b9b]">{{ $t('fee') }}</p>
          <p class="font-semibold">
            {{ formatBalance(withdrawalFee) }} {{ token }} (${{
              formatBalance(withdrawalFee * tokenPrice)
            }})
          </p>
        </div>
        <div
          class="absolute left-[1.1rem] top-18 bg-[#2c2c2c] w-1 h-14 rounded"
        ></div>
        <div
          class="absolute left-[1.7rem] top-[7.25rem] rotate-90 bg-[#2c2c2c] w-1 h-5 rounded"
        ></div>
      </div>

      <!-- Sending Amount -->
      <div class="flex justify-between items-center pl-15 pt-4 pb-2">
        <div>
          <p class="text-sm text-[#9b9b9b]">{{ $t('sending') }}</p>
          <p class="font-semibold">
            {{ formatBalance(amount) }} {{ token }} (${{
              formatBalance(amount * tokenPrice)
            }})
          </p>
        </div>
      </div>

      <!-- Network -->
      <div class="flex items-center space-x-3">
        <img :src="chainImage" alt="chain" class="w-9 h-9 rounded-full" />
        <div>
          <p class="text-sm text-[#9b9b9b]">{{ $t('network') }}</p>
          <p class="font-semibold">{{ chainFullName }} ({{ chain }})</p>
        </div>
      </div>

      <!-- Address -->
      <div class="flex items-center space-x-3">
        <div
          class="w-9 h-9 flex items-center justify-center bg-blue-600 rounded-full"
        >
          <UIcon name="ci:arrow-up-right-md" class="text-white text-xl" />
        </div>
        <div class="break-all">
          <p class="text-sm text-[#9b9b9b]">{{ $t('to') }}</p>
          <div class="flex flex-row items-center justify-center space-x-2">
            <p class="font-semibold text-blue-700">{{ address }}</p>
            <Transition name="fade-scale" mode="out-in">
              <UIcon
                :key="copy"
                :name="copy ? 'fluent-mdl2:accept-medium' : 'mi:copy'"
                class="w-5 h-5 cursor-pointer duration-200 transition-transform text-[#9b9b9b]"
                @click="copyToClipboard"
              />
            </Transition>
          </div>
        </div>
      </div>
    </section>

    <!-- Confirm Button -->
    <button
      @click="submitWithdrawal"
      class="bottom-2 w-[calc(100%-2rem)] cursor-pointer fixed rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
      :disabled="loading"
      :class="{ 'opacity-50 cursor-not-allowed': loading }"
    >
      {{ $t('confirm') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWithdrawalApi } from '@/composables/useWithdrawalApi'
import Spinner from '@/components/Spinner.vue'

const route = useRoute()
const router = useRouter()

// Подключаем новый Pinia composable
const {
  createWithdrawal,
  getAllTokens,
  getChainsForToken,
  isLoading,
  errorMessage,
} = useWithdrawalApi()

const loading = ref(true)
const token = ref('')
const tokenPrice = ref(0)
const chain = ref('')
const chainFullName = ref('')
const tokenImage = ref('')
const chainImage = ref('')
const withdrawalFee = ref(0)
const amount = ref(0)
const copy = ref(false)
const address = ref('')

const totalAmount = computed(() => amount.value + withdrawalFee.value)

const formatBalance = (value: number, maxDecimals = 8): string => {
  const [integer, decimal] = value.toString().split('.')
  const formattedInteger = Number(integer).toLocaleString('en-US')
  if (!decimal || Number(decimal) === 0) return formattedInteger
  return formattedInteger + '.' + decimal.slice(0, maxDecimals)
}

const copyToClipboard = async () => {
  try {
    await navigator.clipboard.writeText(address.value)
    copy.value = true
    setTimeout(() => (copy.value = false), 2000)
  } catch (err) {
    copy.value = false
    console.error(err)
  }
}

onMounted(async () => {
  loading.value = true
  token.value = route.query.token as string
  chain.value = route.query.chain as string
  amount.value = Number(route.query.amount)
  address.value = route.query.address as string

  if (!token.value || !chain.value) {
    router.push('/withdraw')
    return
  }

  try {
    await getAllTokens()
    const tokens = getAllTokens() // возвращает массив токенов из Pinia
    const tokenData = tokens.find((t) => t.symbol === token.value)

    const chains = await getChainsForToken(token.value)
    const chainData = chains.find((c) => c.name === chain.value)

    if (tokenData) {
      tokenPrice.value = tokenData.price || 0
      tokenImage.value =
        tokenData.imageBase64 && tokenData.imageType
          ? `data:${tokenData.imageType};base64,${tokenData.imageBase64}`
          : tokenData.imageDataUrl || ''
      withdrawalFee.value = tokenData.withdrawalFee || 0
    }

    if (chainData) {
      chainFullName.value = chainData.fullName || ''
      chainImage.value =
        chainData.imageBase64 && chainData.imageType
          ? `data:${chainData.imageType};base64,${chainData.imageBase64}`
          : chainData.imageDataUrl || ''
    }
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }

  // Telegram WebApp integration
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => {
      const tokenQuery = route.query.token || ''
      router.push(`/withdraw/chain?token=${tokenQuery}`)
    })
  }
})

const submitWithdrawal = async () => {
  loading.value = true

  try {
    const res = await createWithdrawal(
      token.value,
      chain.value,
      amount.value.toString(),
      address.value
    )

    if (res.status === 'success') {
      router.push({
        path: '/withdraw/success',
        query: { withdrawalData: JSON.stringify(res.data) },
      })
    } else {
      console.error(res.message)
    }
  } catch (err) {
    console.error(err)
  } finally {
    loading.value = false
  }
}
</script>
