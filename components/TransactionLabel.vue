<template>
  <section class="w-full">
    <!-- Header -->
    <div
      v-if="showHeader"
      class="flex flex-row justify-between items-center mb-4"
    >
      <h3 class="text-base font-semibold text-[#9b9b9b]">
        {{ $t('transactionHistory') }}
      </h3>
      <button
        v-if="hasTransactions && !isLoading"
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

    <!-- Error state -->
    <div
      v-if="error"
      class="flex flex-col items-center justify-center w-full my-6 p-4 bg-red-500/10 rounded-lg"
    >
      <p class="text-red-500 text-sm mb-2">{{ error }}</p>
      <button
        @click="handleRetry"
        :disabled="isLoading"
        class="px-4 py-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-sm rounded transition-colors"
      >
        {{ $t('retry') }}
      </button>
    </div>

    <!-- Loading -->
    <div
      v-else-if="isLoading && !hasTransactions"
      class="flex flex-col items-center justify-center w-full my-6"
    >
      <Spinner />
      <span class="text-gray-400 mt-2">{{ $t('loading') }}</span>
    </div>

    <!-- Empty -->
    <div
      v-else-if="!hasTransactions && !isLoading"
      class="flex flex-col items-center justify-center w-full my-8 text-gray-400"
    >
      <UIcon name="radix-icons:file-text" class="w-12 h-12 mb-2 opacity-50" />
      <p>{{ $t('noTransactions') }}</p>
    </div>

    <!-- Transaction list -->
    <div v-else class="relative">
      <div
        v-if="isFetching && hasTransactions"
        class="absolute top-0 left-0 right-0 z-10 flex justify-center py-2"
      >
        <div
          class="bg-blue-500/20 px-3 py-1 rounded-full flex items-center gap-2"
        >
          <Spinner class="w-4 h-4" />
          <span class="text-xs text-blue-400">{{ $t('updating') }}</span>
        </div>
      </div>

      <!-- Grouped by date -->
      <div v-for="group in groupedTransactions" :key="group.date" class="mb-6">
        <h3 class="text-base font-semibold text-[#9b9b9b] mb-2">
          {{ group.displayDate }}
        </h3>

        <div
          v-for="tx in group.items"
          :key="tx.id"
          :class="[
            'flex items-center w-full',
            isClickable ? 'cursor-pointer group' : '',
          ]"
          @click="handleClick(tx)"
        >
          <!-- Icon -->
          <span
            class="w-10.5 h-10.5 rounded-full flex items-center justify-center mr-3 flex-shrink-0"
            :class="getStatusBgClass(tx.status)"
          >
            <UIcon :name="getTransactionIcon(tx.type)" class="w-6 h-6 text-white" />
          </span>

          <!-- Details -->
          <div
            class="flex flex-1 items-center justify-between py-3 border-b transition-colors duration-200 border-[#313131]"
            :class="{ 'group-hover:border-blue-700': isClickable }"
          >
            <div class="flex flex-col">
              <div class="flex items-center gap-2">
                <span class="font-medium text-white">{{ getTransactionLabel(tx.type) }}</span>
                <span
                  v-if="tx.status !== 'completed'"
                  class="text-xs px-2 py-0.5 rounded-full"
                  :class="getStatusBadgeClass(tx.status)"
                >
                  {{ getStatusLabel(tx.status) }}
                </span>
              </div>
              <span class="text-sm text-[#9b9b9b]">{{ formatDate(tx.date) }}</span>
            </div>

            <div class="flex flex-col items-end">
              <span :class="getTransactionColor(tx, userId)" class="font-medium">
                {{ getTransactionSign(tx, userId) }}{{ formatAmount(tx.amount, 4) }}
                {{ tx.token }}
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
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import Spinner from './Spinner.vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useTokenTransactions } from '@/composables/useTokenTransactions'

const props = withDefaults(
  defineProps<{
    showHeader?: boolean
    isClickable?: boolean
    tokenId: number
    userId?: number
  }>(),
  {
    showHeader: true,
    isClickable: true,
  }
)

const router = useRouter()
const authStore = useAuthStore()
const { isAuthenticated } = storeToRefs(authStore)

const {
  transactions,
  isLoading,
  error,
  hasTransactions,
  fetchTokenTransactions,
  formatDate,
  formatAmount,
  getTransactionLabel,
  getTransactionIcon,
  getTransactionSign,
  getTransactionColor,
  getStatusLabel,
  getStatusBgClass,
  getStatusBadgeClass,
  groupedTransactions,
  invalidateCache,
} = useTokenTransactions()

const isFetching = ref(false)

async function handleRefresh() {
  try {
    isFetching.value = true
    invalidateCache(props.tokenId)
    await fetchTokenTransactions(props.tokenId, { force: true })
  } finally {
    isFetching.value = false
  }
}

async function handleRetry() {
  await handleRefresh()
}

function handleClick(tx: any) {
  if (!props.isClickable) return
  router.push(`/history/${tx.id}?type=${tx.type}`)
}

onMounted(async () => {
  if (isAuthenticated.value) {
    await fetchTokenTransactions(props.tokenId)
  }
})

watch(isAuthenticated, async (newAuth, oldAuth) => {
  if (newAuth && !oldAuth) {
    await fetchTokenTransactions(props.tokenId, { force: true })
  } else if (!newAuth && oldAuth) {
    transactions.value = []
  }
})
</script>
