<template>
  <div class="flex flex-col items-center justify-center w-full mt-4">
    <!-- Header -->
    <section class="flex flex-col items-center justify-center text-center w-full">
      <h2 class="text-base font-semibold uppercase self-start text-[#9b9b9b] mb-4">
        {{ $t('transactionHistory') }}
      </h2>
    </section>

    <!-- Main content -->
    <section class="flex flex-col w-full">
      <!-- Loading -->
      <div v-if="isLoading" class="flex flex-col items-center justify-center">
        <Spinner />
        <span class="text-[#9b9b9b] mt-2">{{ $t('loading') }}</span>
      </div>

      <!-- Error -->
      <div v-else-if="hasError" class="text-red-500 text-center my-4">
        {{ errorMessage }}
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
        :isClickable="true"
        :showHeader="false"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import TransactionLabel from '@/components/TransactionLabel.vue'

import { useHistoryStore } from '@/stores/useHistoryStore'
import { useAuthApi } from '@/composables/useAuthApi'
import { useAuthStore } from '@/stores/useAuthStore'

/* ======================================================
 * ====== STORES ========================================
 * ====================================================== */
const historyStore = useHistoryStore()
const authStore = useAuthStore()
const authApi = useAuthApi()

const { 
  isLoading, 
  hasError, 
  hasTransactions,  // Changed from hasHistory to hasTransactions
  transactions,
  historyError,
  isCacheValid 
} = storeToRefs(historyStore)

const userId = computed(() => authApi.devTelegramId || 0)
const errorMessage = computed(() => historyError.value || $t('unknownError'))

/* ======================================================
 * ====== LOAD HISTORY ==================================
 * ====================================================== */
onMounted(async () => {
  // Fetch all history data to populate the transactions array
  await historyStore.refreshHistory()
  
  // Convert raw history data to TransactionUI format
  await historyStore.convertHistoryToTransactions()
})
</script>