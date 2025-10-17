<template>
  <div class="flex flex-col items-center justify-center w-full mt-4">
    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-gray-400">{{ $t('loading')}}</span>
    </div>

    <template v-else-if="token">
      <!-- Token Icon & Balance -->
      <section
        class="flex flex-col items-center space-y-3 justify-center w-full"
      >
        <!-- Token Icon -->
        <div
          class="w-20 h-20 rounded-full bg-white flex self-center justify-self-center overflow-hidden"
        >
          <img
            :src="getTokenIcon(token.symbol)"
            :alt="token.symbol"
            class="w-20 h-20"
          />
        </div>

        <!-- Balance -->
        <div
          class="relative flex flex-col items-center justify-center text-center space-y-1.5 w-full"
        >
          <h1>{{ $t('your')}} {{ token.name }} {{ $t('balance')}}</h1>
          <!-- USD Balance -->
           <div class="flex flex-row items-center justify-center relative">
          <h1 class="text-3xl font-bold text-white">
            {{
              totalBalance
            }}
          </h1>

          <!-- Eye Button absolute, centered vertically & horizontally relative to h1 -->
          <UButton
            size="xl"
            :icon="showBalance ? 'famicons:eye' : 'famicons:eye-off'"
            @click="toggleShowBalance"
            class="absolute right-[-2.5rem] cursor-pointer text-[#9b9b9b] bg-transparent hover:bg-transparent active:bg-transparent"
          />
          </div>

          <!-- Token Balance -->
          <h2 class="text-[#9b9b9b] relative z-10">
            {{
              itemBalance
            }}
          </h2>
        </div>
      </section>

      <!-- Action Buttons -->
      <section
        class="flex justify-center items-center w-full mt-4 mb-4 space-x-8"
      >
        <button
          class="cursor-pointer flex flex-col items-center justify-center"
        >
          <UButton
            @click="handleDepositClick"
            icon="ic:round-call-received"
            class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 p-2 cursor-pointer text-white rounded-full transition-colors duration-200"
          />
          <p class="mt-1 text-white font-semibold text-sm">{{ $t('deposit') }}</p>
        </button>

        <!-- Withdraw -->
        <button
          class="cursor-pointer flex flex-col items-center justify-center"
        >
          <UButton
            icon="ic:round-call-made"
            @click="handleWithdrawClick"
            class="bg-blue-800 active:bg-blue-700 hover:bg-blue-700 p-2 cursor-pointer text-white rounded-full transition-colors duration-200"
          />
          <p class="mt-1 text-white font-semibold text-sm">{{ $t('withdraw') }}</p>
        </button>
      </section>
      
      <TransactionLabel
        :userId="getUser()?.id"
        :showHeader="false"
        :isClickable="true"
        :tokenId="token.id"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import TransactionLabel from '@/components/TransactionLabel.vue'
import Spinner from '@/components/Spinner.vue'
import { useAuthStore } from '@/stores/useAuthStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useHistoryStore } from '@/stores/useHistoryStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { useSettingsStore } from '@/stores/useSettingsStore'

const hidedBalance = '•••'
const router = useRouter()

const tokenStore = useTokenStore()
const settingsStore = useSettingsStore()
const authStore = useAuthStore()
const balanceStore = useBalanceStore()
const historyStore = useHistoryStore()
const invoiceStore = useInvoiceStore()
const checkStore = useCheckStore()

const { isLoadingTokens, tokensError } = storeToRefs(tokenStore)
const { showBalance } = storeToRefs(settingsStore)
const { isLoadingBalances, balancesError } = storeToRefs(balanceStore)
const { isLoadingDeposits, isLoadingWithdrawals, historyError } = storeToRefs(historyStore)
const { isLoadingChecks, checksError } = storeToRefs(checkStore)
const { isLoadingInvoices, invoicesError } = storeToRefs(invoiceStore)

const { getTokenByIdStore, getTokenIcon } = tokenStore

const { getAvailableBalance, getBalanceItem } = balanceStore
const { getUser } = authStore

const token = getTokenByIdStore(Number(router.currentRoute.value.params.id))

const totalBalance = computed(() => 
  showBalance.value
    ? `${getAvailableBalance(token.symbol)} $`
    : hidedBalance
)

const itemBalance = computed(() => {
  if (!token) return 0

  const balance = getBalanceItem(token.symbol)
  return showBalance.value
    ? `${balance?.available ?? 0} ${token.symbol}`
    : hidedBalance
})


const handleDepositClick = () => {
  router.push({
    name: '/deposit/chain',
    params: { symbol: token.symbol },
  })
}

const handleWithdrawClick = () => {
  router.push({
    name: '/withdraw/chain',
    params: { symbol: token.symbol },
  })
}


const toggleShowBalance = () => {
  showBalance.value = !showBalance.value
}

const isLoading = computed(() => 
  isLoadingTokens.value || isLoadingBalances.value || isLoadingDeposits.value || isLoadingWithdrawals.value || isLoadingChecks.value || isLoadingInvoices.value
)

const hasError = computed(() => 
  tokensError.value || balancesError.value || historyError.value || checksError.value || invoicesError.value
)

const errorMessage = computed(() => 
  tokensError.value || balancesError.value || historyError.value || checksError.value || invoicesError.value || 'Unknown error'
)
async function handleRetry(): Promise<void> {
  try {
    await Promise.all([
      balanceStore.getBalanceItem(token.symbol),
      historyStore.fetchDepositById(token.id),
      historyStore.fetchWithdrawalById(token.id),
      checkStore.fetchUserChecks(),
      invoiceStore.fetchUserInvoices(),
    ])
  } catch (error) {
    console.error('Retry failed:', error)
  }
}
</script>