<template>
  <div class="flex flex-col justify-center items-center">
    <!-- Loading State -->
    <div
      v-if="isLoading"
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
            {{ totalBalanceUsd }}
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
        class="flex flex-row justify-center w-full mt-8 mb-12 space-x-8"
      >
        <div class="flex flex-col items-center justify-center ">
          <!-- Deposit -->
          <UButton
            to="/deposit"
            icon="ic:round-call-received"
            class="flex flex-col items-center justify-center bg-blue-800 active:bg-blue-700 hover:bg-blue-700 text-white rounded-full p-2 transition-colors duration-200"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{ $t('deposit') }}</span>
          </div>

          <div class="flex flex-col items-center justify-center">
          <!-- Withdraw -->
          <UButton
            to="/withdraw"
            icon="ic:round-call-made"
            class="flex flex-col items-center justify-center bg-blue-800 active:bg-blue-700 hover:bg-blue-700 text-white rounded-full p-2 transition-colors duration-200"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{ $t('withdraw') }}</span>
          </div>

          <!-- History -->
          <div class="flex flex-col items-center justify-center">
          <UButton
            to="/history"
            icon="octicon:history-24"
            class="flex flex-col items-center justify-center bg-blue-800 active:bg-blue-700 hover:bg-blue-700 text-white rounded-full p-2 transition-colors duration-200"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{ $t('history') }}</span>
          </div>
      </section>

      <CryptoAssets />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted} from 'vue'
import { useRoute } from 'vue-router'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/useSettingsStore'
import Spinner from '@/components/Spinner.vue'

const route = useRoute()
const balanceStore = useBalanceStore()
const settingsStore = useSettingsStore()

const { isLoadingBalances } = storeToRefs(balanceStore)
const { showBalance } = storeToRefs(settingsStore)
const { totalAvailableBalance, fetchBalances, refreshBalances } = balanceStore

const hiddenBalance = '•••'

const isLoading = computed(() => isLoadingBalances.value)

const totalBalanceUsd = computed(() =>
  showBalance.value ? formatBalance(totalAvailableBalance) : hiddenBalance
)

const toggleShowBalance = () => {
  showBalance.value = !showBalance.value
}

onMounted(async () => {
    await fetchBalances({ force: true })
    if (process.client && window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    updateBackButton()
  }
})

// Auto-refresh balances every 30 seconds
let refreshInterval: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  refreshInterval = setInterval(() => {
    if (document.visibilityState === 'visible') {
      balanceStore.fetchBalances({ force: true }).catch(err => {
        console.warn('[WalletHome] Background refresh failed:', err)
      })
    }
  }, 30000)
})

onUnmounted(() => {
  if (refreshInterval) clearInterval(refreshInterval)
})

function formatBalance(value: number): string {
  if (!value || isNaN(value)) return '0.00'
  return value.toFixed(2).replace(/\.00$/, '')
}

function updateBackButton() {
  if (!process.client || !window.Telegram?.WebApp) return
  const WebApp = window.Telegram.WebApp
  if (route.path === '/') {
    WebApp.BackButton.hide()
  } else {
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => WebApp.close())
  }
}

declare global {
  interface Window {
    Telegram?: any
  }
}
</script>
