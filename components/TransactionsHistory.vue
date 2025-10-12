<template>
  <section class="w-full">
    <!-- Header -->
    <div v-if="showHeader" class="flex flex-row justify-between items-center mb-4">
      <h3 class="text-base font-semibold text-[#9b9b9b]">
        {{ $t('transactionHistory') }}
      </h3>
      <button
        v-if="hasTransactions && !loading"
        @click="handleRefresh"
        :disabled="isFetching"
        class="text-blue-500 hover:text-blue-400 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
      >
        <UIcon 
          name="radix-icons:reload" 
          class="w-4 h-4"
          :class="{ 'animate-spin': isFetching }"
        />
      </button>
    </div>

    <!-- Error state with retry -->
    <div
      v-if="error"
      class="flex flex-col items-center justify-center w-full my-6 p-4 bg-red-500/10 rounded-lg"
    >
      <p class="text-red-500 text-sm mb-2">{{ error }}</p>
      <button
        @click="handleRetry"
        :disabled="loading"
        class="px-4 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-sm rounded transition-colors"
      >
        {{ $t('retry') }}
      </button>
    </div>

    <!-- Loading state (first load only) -->
    <div
      v-else-if="loading && !hasTransactions"
      class="flex flex-col items-center justify-center w-full my-6"
    >
      <Spinner />
      <span class="text-gray-400 mt-2">{{ $t('loading') }}</span>
    </div>

    <!-- Empty state -->
    <div
      v-else-if="!hasTransactions && !loading"
      class="flex flex-col items-center justify-center w-full my-8 text-gray-400"
    >
      <UIcon name="radix-icons:file-text" class="w-12 h-12 mb-2 opacity-50" />
      <p>{{ $t('noTransactions') }}</p>
    </div>

    <!-- Transaction groups -->
    <div v-else class="relative">
      <!-- Loading overlay for refresh -->
      <div
        v-if="isFetching && hasTransactions"
        class="absolute top-0 left-0 right-0 z-10 flex justify-center py-2"
      >
        <div class="bg-blue-500/20 px-3 py-1 rounded-full flex items-center gap-2">
          <Spinner class="w-4 h-4" />
          <span class="text-xs text-blue-400">{{ $t('updating') }}</span>
        </div>
      </div>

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
            class="w-10.5 h-10.5 rounded-full flex items-center justify-center mr-3 flex-shrink-0"
            :class="getStatusBgClass(tx.status)"
          >
            <UIcon
              :name="getTransactionIcon(tx.type)"
              class="w-6 h-6 text-white"
            />
          </span>

          <!-- Transaction Details -->
          <div
            class="flex flex-1 items-center justify-between py-3 border-b transition-colors duration-200 border-[#313131]"
            :class="{ 'group-hover:border-blue-700': isClickable }"
          >
            <div class="flex flex-col">
              <div class="flex items-center gap-2">
                <span class="font-medium text-white">
                  {{ getTransactionLabel(tx.type) }}
                </span>
                <!-- Status badge for pending/failed -->
                <span
                  v-if="tx.status !== 'completed'"
                  class="text-xs px-2 py-0.5 rounded-full"
                  :class="getStatusBadgeClass(tx.status)"
                >
                  {{ getStatusLabel(tx.status) }}
                </span>
              </div>
              <span class="text-sm text-[#9b9b9b]">
                {{ formatTransactionDate(tx.date) }}
              </span>
            </div>

            <div class="flex flex-col items-end">
              <span 
                :class="getTransactionColor(tx, userId)" 
                class="font-medium"
              >
                {{ getTransactionSign(tx, userId) }}{{ formatAmount(tx.amount, 4) }} {{ tx.token }}
              </span>
              <span class="text-sm text-[#9b9b9b]">
                ${{ formatAmount(tx.amount * (tx.tokenPrice || 0), 2) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import Spinner from './Spinner.vue'
import { useTransactionsApi } from '@/composables/useTransactionsApi'
import { useAuthStore } from '@/stores/useAuthStore'
import type { Transaction } from '@/stores/useTransactionsStore'

// Props
const props = withDefaults(
  defineProps<{
    showHeader?: boolean
    isClickable?: boolean
    userId?: number
  }>(),
  {
    showHeader: true,
    isClickable: true,
  }
)

// Router
const router = useRouter()

// Composables
const {
  fetchAll,
  refreshTransactions,
  clearTransactionData,
  transactionGroups,
  loading,
  error,
  hasTransactions,
  isFetching,
  formatTransactionDate,
  formatAmount,
  getTransactionLabel,
  getTransactionIcon,
  getTransactionSign,
  getTransactionColor,
  getStatusLabel,
  getStatusColor,
} = useTransactionsApi()

// Auth store
const authStore = useAuthStore()
const { isAuthenticated } = storeToRefs(authStore)

// Methods
function getStatusBgClass(status: string): string {
  const map: Record<string, string> = {
    pending: 'bg-yellow-600',
    completed: 'bg-blue-800',
    failed: 'bg-red-600',
    cancelled: 'bg-gray-600',
  }
  return map[status] || 'bg-blue-800'
}

function getStatusBadgeClass(status: string): string {
  const map: Record<string, string> = {
    pending: 'bg-yellow-500/20 text-yellow-500',
    failed: 'bg-red-500/20 text-red-500',
    cancelled: 'bg-gray-500/20 text-gray-500',
  }
  return map[status] || 'bg-gray-500/20 text-gray-500'
}

function handleClick(tx: Transaction): void {
  if (!props.isClickable) return

  const transactionId = ['check', 'invoice'].includes(tx.type)
    ? tx.publicId || tx.id
    : tx.id

  router.push(`/history/${transactionId}?type=${tx.type}`)
}

async function handleRefresh(): Promise<void> {
  try {
    await refreshTransactions()
  } catch (err) {
    console.error('Failed to refresh transactions:', err)
  }
}

async function handleRetry(): Promise<void> {
  try {
    await fetchAll({ force: true })
  } catch (err) {
    console.error('Retry failed:', err)
  }
}

// Lifecycle
onMounted(async () => {
  if (isAuthenticated.value) {
    try {
      await fetchAll()
    } catch (err) {
      console.error('Failed to load transactions:', err)
    }
  }
})

// Watch auth status
watch(isAuthenticated, async (newAuth, oldAuth) => {
  if (newAuth && !oldAuth) {
    // User logged in - fetch transactions
    try {
      await fetchAll({ force: true })
    } catch (err) {
      console.error('Failed to load transactions after login:', err)
    }
  } else if (!newAuth && oldAuth) {
    // User logged out - clear transactions
    clearTransactionData()
  }
})
</script>