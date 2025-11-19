<template>
  <div class="flex flex-col items-center justify-center w-full mt-5">
    <!-- Header -->
    <section class="fixed flex-row flex top-6 z-100 max-w-[96%] w-full justify-between items-center">
      <div class="flex flex-row space-x-2 px-4 py-2 bg-[#1d1d1d] border-2 border-[#2c2c2c] rounded-full">
        <UButton class="text-base duration-400 hover:text-blue-600 active:text-blue-800 cursor-pointer px-0 py-0 bg-transparent active:bg-transparent hover:bg-transparent font-semibold uppercase text-[#9b9b9b]" to="/invoice/choose">
          {{ $t('createInvoice') }}
        </UButton>
        <span class="text-[#9b9b9b]">|</span>
        <UButton class="text-base duration-400 hover:text-blue-600 active:text-blue-800 cursor-pointer px-0 py-0 bg-transparent active:bg-transparent hover:bg-transparent font-semibold uppercase text-[#9b9b9b]" to="/invoice/activate">
          {{ $t('activateInvoice') }}
        </UButton>
      </div>
      <div
        class="flex items-center border-2 w-[30rem] bg-[#1d1d1d] rounded-full border-[#2c2c2c] transition-all duration-200 focus-within:border-blue-600"
      >
        <UIcon
          name="iconamoon:search-fill"
          class="mx-4 text-[1.5rem] text-[#9b9b9b]"
        />
        <input
          v-model="search"
          type="text"
          @focus="isFocused = true"
          @blur="isFocused = false"
          :placeholder="isFocused ? '' : `${$t('searchInvoice')}`"
          class="w-full text-white py-2 outline-none bg-transparent"
        />
        <UButton
          icon="solar:filter-linear"
          class="cursor-pointer px-0 py-0 mx-4 text-[1.5rem] bg-transparent active:bg-transparent hover:bg-transparent text-[#9b9b9b]"
        />
      </div>
    </section>

    <section class="relative flex flex-row justify-center items-center w-full mb-6">
      <h2 class="text-base font-semibold justify-center text-center self-center flex px-0 py-0 uppercase text-[#9b9b9b]">
        {{ $t('myInvoices') }}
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
      <div v-else-if="invoiceTransactions.length === 0" class="text-gray-500 text-center my-6">
        {{ $t('noTransactions') }}
      </div>

      <!-- Transactions -->
      <TransactionLabel
        v-else
        :transactions="filteredInvoices"
        :userId="userId"
        :isClickable="true"
        :showHeader="false"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import Spinner from '@/components/Spinner.vue'
import TransactionLabel from '@/components/TransactionLabel.vue'
import { useHistoryStore } from '@/stores/useHistoryStore'
import { useAuthStore } from '@/stores/useAuthStore'

/* ======================================================
 * ====== STORES ========================================
 * ====================================================== */
const historyStore = useHistoryStore()
const authStore = useAuthStore()

const search = ref<string>('')
const isFocused = ref<boolean>(false)

const { 
  isLoading, 
  hasError, 
  hasTransactions,  // Changed from hasHistory to hasTransactions
  transactions,
  historyError,
  isCacheValid 
} = storeToRefs(historyStore)

const invoiceTransactions = computed(() => {
  return transactions.value.filter((tx) => {
    const isInvoice = tx.type && tx.type.toLowerCase() === 'invoice'
    return isInvoice
  })
})

const filteredInvoices = computed(() => {
  const invoicesOnly = invoiceTransactions.value || []

  if (invoicesOnly.length === 0) return []

  const term = search.value.trim().toLowerCase()

  if (!term) return invoicesOnly

  const filtered = invoicesOnly.filter((invoice) => {
    const matches = invoice.publicId && invoice.publicId.toLowerCase().includes(term)
    return matches
  })
  return filtered
})

const userId = computed(() => authStore.user?.id || 0)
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