<template>
  <div class="flex flex-col justify-center items-center">
    <!-- Loading State -->
    <div
      v-if="loading"
      class="flex flex-col items-center justify-center w-full my-6"
    >
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <template v-else>
      <!-- Top balance -->
      <section
        class="flex flex-col items-center justify-items-center w-full mt-6"
      >
        <div class="text-4xl font-bold flex items-center justify-center">
          <UIcon name="pepicons-pop:dollar" class="text-[#9b9b9b]" />
          <h1>
            {{ showBalance ? formatBalance(totalBalanceUsd) : hidedBalance }}
          </h1>
          <UButton
            size="xl"
            :icon="showBalance ? 'famicons:eye' : 'famicons:eye-off'"
            @click="toggleShowBalance"
            class="text-[#9b9b9b] cursor-pointer bg-transparent hover:bg-transparent active:bg-transparent"
          />
        </div>
        <span class="text-[#9b9b9b] text-[1rem] pt-1 flex flex-row">
          {{ $t('totalBalanceIn') }} <CurrencyLink text="USD" />
        </span>
      </section>

      <!-- Actions -->
      <section
        class="flex flex-col items-center justify-center w-full mt-8 mb-12"
      >
        <div class="flex flex-row items-center justify-center space-x-8">
          <!-- Deposit -->
          <button
            class="cursor-pointer flex flex-col items-center justify-center"
          >
            <UButton
              to="/deposit"
              icon="ic:round-call-received"
              class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
            />
            <p class="mt-1 text-white font-semibold text-sm">
              {{ $t('deposit') }}
            </p>
          </button>

          <!-- Withdraw -->
          <button
            class="cursor-pointer flex flex-col items-center justify-center"
          >
            <UButton
              icon="ic:round-call-made"
              to="/withdraw"
              class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
            />
            <p class="mt-1 text-white font-semibold text-sm">
              {{ $t('withdraw') }}
            </p>
          </button>

          <button
            class="cursor-pointer flex flex-col items-center justify-center"
          >
            <UButton
              icon="octicon:history-24"
              to="/history"
              class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
            />
            <p class="mt-1 text-white font-semibold text-sm">
              {{ $t('history') }}
            </p>
          </button>
        </div>
      </section>

      <!-- Asset list -->
      <CryptoAssets :showBalance="showBalance" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import Spinner from '@/components/Spinner.vue'
import { useRoute } from 'vue-router'
import { useBalanceApi } from '@/composables/useBalanceApi'
import { useTokenApi } from '@/composables/useTokenApi'

declare global {
  interface Window {
    Telegram: any
  }
}

const showBalance = ref(true)
const hidedBalance = '•••'
const route = useRoute()

// Подключаем новые composables (через Pinia)
const {
  getBalances,
  balances,
  isLoading,
  getError,
  getTotalBalance,
} = useBalanceApi()

const { getAllTokens, tokens } = useTokenApi()

// Привязываем состояния к стору
const loading = computed(() => isLoading.value)
const error = computed(() => getError.value)

// Telegram back button handler
const updateBackButton = () => {
  const WebApp = window.Telegram?.WebApp
  if (!WebApp) return

  if (route.path === '/') {
    WebApp.BackButton.hide()
  } else {
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => {
      WebApp.close()
    })
  }
}

watch(
  () => route.path,
  () => {
    updateBackButton()
  }
)

onMounted(async () => {
  const WebApp = window.Telegram?.WebApp
  if (!WebApp) return

  WebApp.ready()
  WebApp.expand()
  updateBackButton()

  try {
    await getBalances()
    await getAllTokens()
  } catch (err) {
    console.error('Failed to fetch data:', err)
  }
})

// Форматирование и расчет баланса
function formatBalance(value: number) {
  return Number(value.toFixed(2)).toString()
}

const totalBalanceUsd = computed(() => {
  if (!balances.value || !tokens.value) return 0
  const uniqueTokens = Array.from(
    new Map(tokens.value.map((t) => [t.symbol, t])).values()
  )
  return uniqueTokens.reduce((acc, token) => {
    const available = Number(balances.value.available[token.symbol] || 0)
    const price = Number(token.price || 0)
    return acc + available * price
  }, 0)
})

function toggleShowBalance() {
  showBalance.value = !showBalance.value
}
</script>
