<template>
  <div class="flex flex-col items-center justify-center w-full mt-4">
    <section
      class="flex flex-col items-center justify-center text-center w-full"
    >
      <h2
        class="text-base font-semibold uppercase self-start text-[#9b9b9b] mb-4"
      >
        {{ $t('transactionHistory') }}
      </h2>
    </section>

    <section class="flex flex-col w-full">
      <!-- Loading State -->
      <div
        v-if="isLoadingAny"
        class="flex flex-col items-center justify-center py-8"
      >
        <Spinner />
        <span class="text-[#9b9b9b] mt-2">{{ $t('loading') }}</span>
      </div>

      <!-- Error State -->
      <div v-else-if="hasError" class="text-red-500 text-center my-4">
        <p>{{ errorMessage }}</p>
        <button
          @click="handleRefresh"
          class="mt-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          {{ $t('retry') }}
        </button>
      </div>

      <!-- Empty State -->
      <div
        v-else-if="!hasTransactions"
        class="flex flex-col items-center justify-center py-12 text-[#9b9b9b]"
      >
        <p>{{ $t('noTransactionsYet') }}</p>
      </div>

      <!-- Transaction Groups -->
      <div v-else class="space-y-6">
        <div
          v-for="group in transactionGroups"
          :key="group.date"
          class="space-y-2"
        >
          <!-- Date Header -->
          <h3 class="text-sm font-semibold text-[#9b9b9b] uppercase">
            {{ group.displayDate }}
          </h3>

          <!-- Transaction List -->
          <div class="space-y-2">
            <div
              v-for="tx in group.transactions"
              :key="getTransactionKey(tx)"
              @click="handleTransactionClick(tx)"
              class="flex items-center justify-between p-4 bg-[#1a1a1a] rounded-lg cursor-pointer hover:bg-[#252525] transition-colors"
            >
              <!-- Left: Icon + Type + Address -->
              <div class="flex items-center space-x-3 flex-1 min-w-0">
                <div class="flex-shrink-0">
                  <Icon
                    :name="getTransactionIcon(tx.type)"
                    class="w-6 h-6 text-[#9b9b9b]"
                  />
                </div>
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-medium text-white">
                    {{ getTransactionLabel(tx.type) }}
                  </p>
                  <p class="text-xs text-[#9b9b9b] truncate">
                    {{ formatAddress(tx) }}
                  </p>
                </div>
              </div>

              <!-- Right: Amount + Status -->
              <div class="flex flex-col items-end flex-shrink-0 ml-4">
                <p class="text-sm font-semibold" :class="getAmountColor(tx)">
                  {{ getTransactionSign(tx) }}{{ formatAmount(tx.amount) }}
                  {{ tx.token }}
                </p>
                <p class="text-xs" :class="getStatusColor(tx.status)">
                  {{ getStatusLabel(tx.status) }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

// Components
import Spinner from '@/components/Spinner.vue'

// Stores
import { useTransactionsStore } from '~/stores/useTransferStore'
import { useHistoryStore } from '@/stores/useHistoryStore'
import { useInvoiceStore } from '@/stores/useInvoiceStore'
import { useCheckStore } from '@/stores/useCheckStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useAuthStore } from '@/stores/useAuthStore'

// API Composables
import { useTransactionsApi } from '~/composables/useTransferApi'
import { useInvoiceApi } from '@/composables/useInvoiceApi'
import { useCheckApi } from '@/composables/useCheckApi'
import { useTokenApi } from '@/composables/useTokenApi'

// Types
import type { Transaction, TransactionType } from '~/stores/useTransferStore'

// ===== Setup =====
const router = useRouter()
const { t, locale } = useI18n()

// Stores
const transactionsStore = useTransactionsStore()
const historyStore = useHistoryStore()
const invoiceStore = useInvoiceStore()
const checkStore = useCheckStore()
const tokenStore = useTokenStore()
const authStore = useAuthStore()

// API Composables
const transactionsApi = useTransactionsApi()
const invoiceApi = useInvoiceApi()
const checkApi = useCheckApi()
const tokenApi = useTokenApi()

// ===== Local State =====
const isInitializing = ref(false)
const initError = ref<string | null>(null)

// ===== Computed Properties =====

// Combined loading state
const isLoadingAny = computed(() => {
  return (
    isInitializing.value ||
    transactionsStore.loading ||
    historyStore.loading.deposits ||
    historyStore.loading.withdrawals ||
    invoiceStore.isLoading ||
    checkStore.isLoadingAny
  )
})

// Combined error state
const hasError = computed(() => {
  return (
    initError.value !== null ||
    transactionsStore.error !== null ||
    historyStore.error.deposits !== null ||
    historyStore.error.withdrawals !== null ||
    invoiceStore.hasErrors ||
    checkStore.errors.userChecks !== null
  )
})

const errorMessage = computed(() => {
  if (initError.value) return initError.value
  if (transactionsStore.error) return transactionsStore.error
  if (historyStore.error.deposits) return historyStore.error.deposits
  if (historyStore.error.withdrawals) return historyStore.error.withdrawals
  if (checkStore.errors.userChecks) return checkStore.errors.userChecks.message
  return t('unknownError')
})

// Get all transactions (deposits, withdrawals, invoices, checks)
const allTransactions = computed<Transaction[]>(() => {
  const transactions: Transaction[] = []

  // Add deposits
  if (historyStore.deposits) {
    transactions.push(
      ...historyStore.deposits.map((d) => ({
        id: d.id,
        type: 'deposit' as TransactionType,
        status: d.status.toLowerCase() as any,
        amount: d.amount,
        token: d.token,
        date: d.createdAt,
        description: d.depositAddress,
      }))
    )
  }

  // Add withdrawals
  if (historyStore.withdrawals) {
    transactions.push(
      ...historyStore.withdrawals.map((w) => ({
        id: w.id,
        type: 'withdrawal' as TransactionType,
        status: w.status.toLowerCase() as any,
        amount: w.amount,
        token: w.token,
        date: w.createdAt,
        description: w.destinationAddress,
      }))
    )
  }

  // Add invoices
  if (invoiceStore.userInvoices) {
    transactions.push(
      ...invoiceStore.userInvoices.map((inv) => ({
        id: inv.id,
        publicId: inv.publicId,
        type: 'invoice' as TransactionType,
        status: inv.status.toLowerCase() as any,
        amount: inv.amount,
        token: inv.tokenSymbol,
        date: inv.createdAt,
        creatorTelegramId: inv.creatorTelegramId,
        recipientTelegramId: inv.activatedByTelegramId,
      }))
    )
  }

  // Add checks
  if (checkStore.userChecks) {
    transactions.push(
      ...checkStore.userChecks.map((check) => ({
        id: check.id,
        publicId: check.publicId,
        type: 'check' as TransactionType,
        status: check.status.toLowerCase() as any,
        amount: check.amount,
        token: check.tokenSymbol,
        date: check.createdAt,
        creatorTelegramId: check.creatorTelegramId,
        recipientTelegramId: check.activatedByTelegramId,
      }))
    )
  }

  // Sort by date (newest first)
  return transactions.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  )
})

const hasTransactions = computed(() => allTransactions.value.length > 0)

// Group transactions by date
const transactionGroups = computed(() => {
  return transactionsApi.groupByDate(allTransactions.value)
})

// Get current user ID
const userId = computed(() => authStore.user?.id || 0)

// ===== Methods =====

/**
 * Initialize all data
 */
async function initializeData() {
  if (!authStore.isAuthenticated) {
    router.push('/login')
    return
  }

  isInitializing.value = true
  initError.value = null

  try {
    // Fetch all data in parallel
    await Promise.all([
      // Fetch tokens first (needed for price info)
      tokenApi.getAllTokens().catch((err) => {
        console.error('Failed to fetch tokens:', err)
      }),
      // Fetch history data
      historyStore.fetchDeposits().catch((err) => {
        console.error('Failed to fetch deposits:', err)
      }),
      historyStore.fetchWithdrawals().catch((err) => {
        console.error('Failed to fetch withdrawals:', err)
      }),
      invoiceApi.getUserInvoices().catch((err) => {
        console.error('Failed to fetch invoices:', err)
      }),
      checkApi.getUserChecks().catch((err) => {
        console.error('Failed to fetch checks:', err)
      }),
    ])
  } catch (err: any) {
    console.error('Failed to initialize history:', err)
    initError.value = err?.message || t('failedToLoadData')
  } finally {
    isInitializing.value = false
  }
}

/**
 * Refresh all data
 */
async function handleRefresh() {
  await initializeData()
}

/**
 * Handle transaction click
 */
function handleTransactionClick(tx: Transaction) {
  const id = tx.publicId || tx.id
  router.push(`/history/${id}?type=${tx.type}`)
}

/**
 * Get unique transaction key
 */
function getTransactionKey(tx: Transaction): string {
  return `${tx.type}-${tx.publicId || tx.id}`
}

/**
 * Format address/description
 */
function formatAddress(tx: Transaction): string {
  if (tx.description) {
    // Truncate address
    const addr = tx.description
    if (addr.length > 20) {
      return `${addr.slice(0, 10)}...${addr.slice(-8)}`
    }
    return addr
  }
  return transactionsApi.formatTransactionDate(tx.date)
}

/**
 * Format amount
 */
function formatAmount(amount: number): string {
  return transactionsApi.formatAmount(amount)
}

/**
 * Get transaction label
 */
function getTransactionLabel(type: TransactionType): string {
  return transactionsApi.getTransactionLabel(type)
}

/**
 * Get transaction icon
 */
function getTransactionIcon(type: TransactionType): string {
  return transactionsApi.getTransactionIcon(type)
}

/**
 * Get transaction sign (+ or -)
 */
function getTransactionSign(tx: Transaction): string {
  return transactionsApi.getTransactionSign(tx, userId.value)
}

/**
 * Get amount color class
 */
function getAmountColor(tx: Transaction): string {
  return transactionsApi.getTransactionColor(tx, userId.value)
}

/**
 * Get status label
 */
function getStatusLabel(status: string): string {
  return transactionsApi.getStatusLabel(status)
}

/**
 * Get status color
 */
function getStatusColor(status: string): string {
  return transactionsApi.getStatusColor(status)
}

// ===== Telegram WebApp Integration =====
declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        ready: () => void
        expand: () => void
        BackButton: {
          show: () => void
          hide: () => void
          onClick: (callback: () => void) => void
          offClick: (callback: () => void) => void
        }
      }
    }
  }
}

let backButtonHandler: (() => void) | null = null

function setupTelegramWebApp() {
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()

    backButtonHandler = () => {
      router.push('/')
    }

    WebApp.BackButton.show()
    WebApp.BackButton.onClick(backButtonHandler)
  }
}

function cleanupTelegramWebApp() {
  if (window.Telegram?.WebApp && backButtonHandler) {
    window.Telegram.WebApp.BackButton.offClick(backButtonHandler)
    window.Telegram.WebApp.BackButton.hide()
    backButtonHandler = null
  }
}

// ===== Lifecycle =====
onMounted(async () => {
  setupTelegramWebApp()
  await initializeData()
})

onUnmounted(() => {
  cleanupTelegramWebApp()
})
</script>

<style scoped>
/* Optional: Add custom styles if needed */
</style>
