<template>
  <div class="flex flex-col items-center justify-center w-full mt-4">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-gray-400 mt-2">{{ $t('loading') }}</span>
    </div>

    <!-- Content -->
    <template v-else>
      <!-- Token Icon & Balance -->
      <section class="flex flex-col items-center space-y-3 justify-center w-full">
        <!-- Token Icon -->
        <div class="w-20 h-20 rounded-full bg-white flex self-center overflow-hidden">
          <img
            :src="getTokenIcon(token.value?.symbol)"
            :alt="token.value?.symbol"
            class="w-20 h-20"
          />
        </div>

        <!-- Balance -->
        <div class="relative flex flex-col items-center justify-center text-center space-y-1.5 w-full">
          <h1>{{ $t('your') }} {{ token.value?.name }} {{ $t('balance') }}</h1>

          <!-- USD Balance + eye -->
          <div class="flex items-center justify-center relative">
            <h1 class="text-3xl font-bold text-white">{{ totalBalance }}</h1>

            <UButton
              size="xl"
              :icon="showBalance ? 'famicons:eye' : 'famicons:eye-off'"
              @click="toggleShowBalance"
              class="absolute right-[-2.5rem] cursor-pointer text-[#9b9b9b] bg-transparent hover:bg-transparent active:bg-transparent"
            />
          </div>

          <!-- Token Balance -->
          <h2 class="text-[#9b9b9b] relative z-10">{{ itemBalance }}</h2>
        </div>
      </section>

      <!-- Action Buttons -->
      <section class="flex justify-center items-center w-full mt-4 mb-4 space-x-8">
        <button class="cursor-pointer flex flex-col items-center justify-center" @click="handleDepositClick">
          <UButton
            icon="ic:round-call-received"
            class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 p-2 cursor-pointer text-white rounded-full transition-colors duration-200"
          />
          <p class="mt-1 text-white font-semibold text-sm">{{ $t('deposit') }}</p>
        </button>

        <button class="cursor-pointer flex flex-col items-center justify-center" @click="handleWithdrawClick">
          <UButton
            icon="ic:round-call-made"
            class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 p-2 cursor-pointer text-white rounded-full transition-colors duration-200"
          />
          <p class="mt-1 text-white font-semibold text-sm">{{ $t('withdraw') }}</p>
        </button>
      </section>

      <!-- Manual Refresh -->
      <section class="flex justify-center mt-2">
        <UButton
          icon="ic:round-refresh"
          @click="loadTokenTransactions(true)"
          class="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded-lg"
        >
          {{ $t('refresh') }}
        </UButton>
      </section>

      <!-- Error -->
      <div v-if="hasError" class="text-red-500 text-center my-4">
        {{ historyError }}
      </div>

      <!-- Empty -->
      <div v-else-if="!hasTransactions" class="text-gray-500 text-center my-6">
        {{ $t('noTransactions') }}
      </div>

      <!-- Transactions -->
      <TransactionLabel
        v-else
        :transactions="transactions"
        :userId="userId"
        :showHeader="false"
        :isClickable="true"
        :tokenId="token.value?.id"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'

import Spinner from '@/components/Spinner.vue'
import TransactionLabel from '@/components/TransactionLabel.vue'

// Stores
import { useAuthStore } from '@/stores/useAuthStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useHistoryStore } from '@/stores/useHistoryStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { useSettingsStore } from '@/stores/useSettingsStore'

/* -------------------------
   Setup & store bindings
   ------------------------- */
const router = useRouter()
const route = useRoute()

const authStore = useAuthStore()
const tokenStore = useTokenStore()
const historyStore = useHistoryStore()
const balanceStore = useBalanceStore()
const settingsStore = useSettingsStore()

const { showBalance } = storeToRefs(settingsStore)
const {
  transactions,
  isLoading,
  hasTransactions,
  hasError,
  historyError
} = storeToRefs(historyStore)

const { fetchTokenTransactions } = historyStore
const { getTokenIcon, getTokenByIdStore } = tokenStore

/* -------------------------
   UI Helpers
   ------------------------- */
const toggleShowBalance = () => {
  showBalance.value = !showBalance.value
}

/* -------------------------
   Derived: token & user
   ------------------------- */
const token = computed(() => getTokenByIdStore(Number(route.params.id)))
const userId = computed(() => authStore.user?.id || 0)

/* -------------------------
   Balance display
   ------------------------- */
const hiddenBalance = '•••'

const totalBalance = computed(() => {
  if (showBalance.value) {
    const v = balanceStore.getAvailableBalance
      ? balanceStore.getAvailableBalance(token.value?.symbol)
      : 0
    return `${v} $`
  }
  return hiddenBalance
})

const itemBalance = computed(() => {
  if (showBalance.value) {
    const v = balanceStore.getBalanceItem
      ? balanceStore.getBalanceItem(token.value?.symbol)?.available
      : 0
    return `${v} $`
  }
  return hiddenBalance
})

/* -------------------------
   Navigation handlers
   ------------------------- */
const handleDepositClick = () => {
  router.push({
    name: '/deposit/chain',
    params: { symbol: token.value?.symbol },
  })
}

const handleWithdrawClick = () => {
  router.push({
    name: '/withdraw/chain',
    params: { symbol: token.value?.symbol },
  })
}

/* -------------------------
   Data fetching
   ------------------------- */
async function loadTokenTransactions(force = false) {
  if (!token.value?.id || !authStore.isAuthenticated) return
  try {
    await fetchTokenTransactions(token.value.id, { force })
  } catch (err) {
    console.error('[AssetDetails] Failed to load transactions:', err)
  }
}

/* -------------------------
   Lifecycle
   ------------------------- */
watch(
  [() => authStore.isAuthenticated, () => token.value?.id],
  async ([isAuth, tokenId]) => {
    if (isAuth && tokenId) {
      await loadTokenTransactions()
    }
  },
  { immediate: true }
)
</script>
