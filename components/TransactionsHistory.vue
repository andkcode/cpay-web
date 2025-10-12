<template>
  <section class="w-full">
    <!-- Header -->
    <h3 v-if="showHeader" class="text-base font-semibold text-[#9b9b9b] mb-4">
      {{ $t('transactionHistory') }}
    </h3>

    <!-- Loading state -->
    <div v-if="loading" class="text-center text-[#9b9b9b]">
      {{ $t('loading') }}...
    </div>

    <!-- Error state -->
    <div v-else-if="error" class="text-center text-red-500">
      {{ error }}
    </div>

    <!-- Empty state -->
    <div
      v-else-if="transactionGroups.length === 0"
      class="text-center text-[#9b9b9b]"
    >
      {{ $t('noTransactions') }}
    </div>

    <!-- Transaction groups -->
    <div v-else>
      <div v-for="group in transactionGroups" :key="group.date" class="mb-6">
        <h3 class="text-base font-semibold text-[#9b9b9b] mb-2">
          {{ group.displayDate }}
        </h3>

        <div
          v-for="tx in group.transactions"
          :key="tx.id"
          :class="[
            'flex items-center w-full',
            isClickable ? 'cursor-pointer group' : '',
          ]"
          @click="handleClick(tx)"
        >
          <!-- Transaction Icon -->
          <span
            class="w-10.5 h-10.5 rounded-full flex items-center justify-center mr-3"
            :class="tx.status === 'pending' ? 'bg-yellow-600' : 'bg-blue-800'"
          >
            <UIcon
              :name="getTransactionIcon(tx.type)"
              class="w-6 h-6 text-white"
            />
          </span>

          <!-- Transaction Details -->
          <div
            class="flex flex-1 items-center justify-between py-3 border-b group-hover:border-blue-700 transition-colors duration-200 border-[#313131]"
          >
            <div class="flex flex-col">
              <span class="font-medium text-white">
                {{ getTransactionLabel(tx.type) }}
              </span>
              <span class="text-sm text-[#9b9b9b]">
                {{ formatTransactionDate(tx.date) }}
              </span>
            </div>

            <div class="flex flex-col items-end">
              <span :class="getTransactionColor(tx, userId)" class="font-medium">
                {{ getTransactionSign(tx, userId) }}{{ tx.amount }} {{ tx.token }}
              </span>
              <span class="text-sm text-[#9b9b9b]">
                ${{ formatAmount(tx.amount * (tx.tokenPrice || 0)) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useTransactionsApi } from '~/composables/useTransactionsApi'
import type { Transaction } from '~/stores/useTransactionsStore'

const router = useRouter()
const {
  fetchAll,
  transactionGroups,
  loading,
  error,
  formatTransactionDate,
  formatAmount,
  getTransactionLabel,
  getTransactionIcon,
  getTransactionSign,
  getTransactionColor,
} = useTransactionsApi()

const props = defineProps<{
  showHeader?: boolean
  isClickable?: boolean
  userId?: number
}>()

/* ======================
   LIFECYCLE
   ====================== */
onMounted(async () => {
  try {
    await fetchAll()
  } catch (err) {
    // Error already handled in store
    // eslint-disable-next-line no-console
    console.error('Failed to load transactions:', err)
  }
})

/* ======================
   HANDLERS
   ====================== */
function handleClick(tx: Transaction) {
  if (!props.isClickable) return
  
  const transactionId = ['check', 'invoice'].includes(tx.type)
    ? tx.publicId || tx.id
    : tx.id
  
  router.push(`/history/${transactionId}?type=${tx.type}`)
}
</script>

<style scoped>
/* Optional styling improvements */
</style>