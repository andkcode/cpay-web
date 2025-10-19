<template>
  <div class="flex flex-col items-center justify-start w-full text-white px-4">
    <div class="flex flex-col items-center w-full">
      <!-- Icon -->
      <div
        class="my-4 relative flex items-center justify-center w-22 h-22 rounded-full bg-blue-600"
      >
        <img
          v-if="getTokenIcon(token.symbol)"
          :src="getTokenIcon(token.symbol)"
          :alt="token.symbol"
          class="w-12 h-12 rounded-full"
        />
        <span
          class="py-1 px-1 bottom-0 right-0 border-2 border-[#232323] bg-red-500 flex justify-center items-center absolute rounded-full"
          ><UIcon name="pepicons-pop:line-x" class="px-0 py-0"
        /></span>
      </div>

      <!-- Message -->
      <h1 class="text-2xl font-bold text-center w-full">
        {{ $t('notEnough') }} {{ token.symbol }} {{ $t('toWithdraw') }}
      </h1>

      <div class="w-full text-gray-400 bg-[#232323] px-4 py-1 rounded-lg my-4">
        <table class="w-full text-start">
          <tr class="border-b border-[#2c2c2c]">
            <td class="py-3">{{ $t('balance') }}</td>
            <td class="text-end font-semibold text-red-500">
              {{ itemBalance }}
            </td>
          </tr>
          <tr class="border-b border-[#2c2c2c]">
            <td class="py-3">{{ $t('withdrawFrom') }}</td>
            <td class="text-end font-semibold text-white">
              {{ token.minWithdrawal }} {{ token.symbol }}
            </td>
          </tr>
          <tr>
            <td class="py-3">{{ $t('fee') }}</td>
            <td class="text-end font-semibold text-white">
              {{ token.withdrawalFee }} {{ token.symbol }}
            </td>
          </tr>
        </table>
      </div>

      <p class="text-center w-full text-gray-400">
        {{ $t('feesAndLimits') }}
        <span class="font-semibold">{{ token.symbol }}</span> {{ $t('inTheNetwork') }}
        <span class="font-semibold">{{ chain?.fullName }} - {{ chain.name }}</span
        >.
      </p>

      <p v-if="errorMessage" class="text-red-500">{{ errorMessage }}</p>
    </div>

    <!-- Button at bottom -->
    <UButton
      :to="`/`"
      class="bottom-1 w-[calc(100%-2rem)] mb-2 fixed rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
    >
      {{ $t('back') }}
    </UButton>
  </div>
</template>
<script setup lang="ts">
import { validateAddress } from '@/utils/validators'
import { ref, computed } from 'vue'
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useWithdrawalStore } from '@/stores/useWithdrawalStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'

// ---------- STATE ----------
const toAddress = ref('')
const withdrawAmount = ref('')
const amountError = ref('')
const addressError = ref('')
const toggleComment = ref(false)

// ---------- STORES ----------
const route = useRoute()
const router = useRouter()
const withdrawalStore = useWithdrawalStore()
const balanceStore = useBalanceStore()
const tokenStore = useTokenStore()

const { withdrawalError, isLoadingList, isProcessing } = storeToRefs(withdrawalStore)
const { getTokenIcon } = tokenStore
const { getBalanceItem, getAvailableBalance } = balanceStore

const chain = computed(() => {
  const key = String(route.params.chain || route.query.chain || '')
  return tokenStore.chainMap[key]
})

const token = computed(() => {
  const symbol = String(route.params.token || route.query.token || '')
  return tokenStore.getTokenBySymbol(symbol)
})

const itemBalance = computed(() => {
  const balance = getBalanceItem(token.value.symbol)
  return `${balance?.available ?? 0} ${token.value.symbol}`
})

const balanceAvailable = computed(() => {
  if (!token.value) return 0
  return getAvailableBalance(token.value.symbol)
})
</script>