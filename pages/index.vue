<template>
  <div class="flex flex-col justify-center items-center">
    <!-- Loading -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full my-6"
    >
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <!-- Main Content -->
    <template v-else>
      <!-- Top Balance -->
      <section class="flex flex-col items-center w-full mt-6">
        <div class="text-4xl font-bold flex items-center justify-center">
          <UIcon name="pepicons-pop:dollar" class="text-[#9b9b9b]" />
          <h1>{{ totalBalanceUsd }}</h1>
          <UButton
            size="xl"
            :icon="showBalance ? 'famicons:eye' : 'famicons:eye-off'"
            @click="toggleShowBalance"
            class="text-[#9b9b9b] cursor-pointer bg-transparent hover:bg-transparent active:bg-transparent"
          />
        </div>
        <span class="text-[#9b9b9b] text-[1rem] pt-1">
          {{ $t('totalBalanceIn') }} <CurrencyLink text="USD" />
        </span>
      </section>

      <!-- Actions -->
      <section class="flex flex-row justify-center w-full mt-8 mb-12 space-x-8">
        <div class="flex flex-col items-center">
          <UButton
            to="/deposit"
            icon="ic:round-call-received"
            class="flex flex-col items-center justify-center bg-blue-800 hover:bg-blue-700 active:bg-blue-700 text-white rounded-full p-2"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{
            $t('deposit')
          }}</span>
        </div>

        <div class="flex flex-col items-center">
          <UButton
            to="/withdraw"
            icon="ic:round-call-made"
            class="flex flex-col items-center justify-center bg-blue-800 hover:bg-blue-700 active:bg-blue-700 text-white rounded-full p-2"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{
            $t('withdraw')
          }}</span>
        </div>

        <div class="flex flex-col items-center">
          <UButton
            to="/history"
            icon="octicon:history-24"
            class="flex flex-col items-center justify-center bg-blue-800 hover:bg-blue-700 active:bg-blue-700 text-white rounded-full p-2"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{
            $t('history')
          }}</span>
        </div>

        <div class="flex flex-col items-center">
          <UButton
            to="/check"
            icon="ion:receipt-outline"
            class="flex flex-col items-center justify-center bg-blue-800 hover:bg-blue-700 active:bg-blue-700 text-white rounded-full p-2"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{
            $t('check')
          }}</span>
        </div>

        <div class="flex flex-col items-center">
          <UButton
            to="/invoice"
            icon="iconamoon:invoice-light"
            class="flex flex-col items-center justify-center bg-blue-800 hover:bg-blue-700 active:bg-blue-700 text-white rounded-full p-2"
          />
          <span class="mt-1 text-white font-semibold text-sm">{{
            $t('invoice')
          }}</span>
        </div>
      </section>

      <CryptoAssets />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import CryptoAssets from '@/components/CryptoAssets.vue'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useSettingsStore } from '@/stores/useSettingsStore'
import { formatBalance } from '~/utils/formatFunctions'

const balanceStore = useBalanceStore()
const tokenStore = useTokenStore()
const settingsStore = useSettingsStore()

// Extract refs
const { isLoadingBalances } = storeToRefs(balanceStore)
const { showBalance } = storeToRefs(settingsStore)
const { totalAvailableBalance } = storeToRefs(balanceStore)
const { __hydrateFromStorage } = balanceStore

const hiddenBalance = '•••'

// Computed states
const isLoading = computed(() => isLoadingBalances.value)

const totalBalanceUsd = computed(() =>
  showBalance.value ? formatBalance(totalAvailableBalance.value) : hiddenBalance
)

// Handlers
const toggleShowBalance = () => {
  showBalance.value = !showBalance.value
}

onMounted(async () => {
  try {
    // ✅ FIX: Hydrate from storage first
    balanceStore.__hydrateFromStorage()

    // ✅ FIX: Only fetch if cache is invalid OR no balances
    // The store's fetchBalances will handle the cache check internally
    if (!balanceStore.isCacheValid || !balanceStore.hasBalances) {
      console.log('[BalancePage] Cache invalid or no balances, fetching...')
      await Promise.all([
        tokenStore.fetchTokens(),
        balanceStore.fetchBalances(),
      ])
    } else {
      console.log('[BalancePage] Using cached balances')
      // ✅ FIX: Don't call fetchBalances at all when cache is valid!
      // If you want background refresh, do it explicitly with a delay:
      // setTimeout(() => {
      //   balanceStore.fetchBalances({ force: false }).catch(console.warn)
      // }, 2000)
    }
  } catch (error) {
    console.error('[BalancePage] Failed to fetch balances:', error)
  }
})
</script>
