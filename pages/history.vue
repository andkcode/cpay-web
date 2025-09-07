<template>
  <div class="flex flex-col mx-auto items-center justify-center w-full max-w-md p-4">

    <section class="flex flex-col items-center w-full mb-4">
      <h2 class="text-base font-bold self-start text-[#8b8b8b] py-4">DEPOSIT HISTORY</h2>
    </section>

    <!-- Deposit List -->
    <section class="flex flex-col w-full overflow-y-auto max-h-[400px]">
      <div v-if="loading" class="text-gray-400 text-center py-4">Loading deposits...</div>
      <div v-else-if="error" class="text-red-500 text-center py-4">{{ error }}</div>
      <div v-else>
        <UButton
          v-for="deposit in deposits"
          :key="deposit.id"
          class="flex bg-transparent hover:bg-blue-600/20 active:bg-blue-800/20 items-center justify-center gap-3 mb-2 px-0 rounded-lg cursor-pointer transition-colors"
        >
          <span
            class="w-12 h-12 flex items-center justify-center rounded-full"
            :class="deposit.status === 'pending' ? 'bg-yellow-600' : 'bg-green-600'"
          >
            <UIcon
              :name="deposit.status === 'pending' ? 'iconamoon:clock-fill' : 'iconamoon:check-fill'"
              class="text-white text-[1.8rem]"
            />
          </span>

          <div class="flex flex-1 items-center justify-between py-2">
            <div class="flex flex-col items-start space-y-1">
              <h1 class="font-bold text-white">{{ deposit.tokenSymbol }}</h1>
              <h1 class="text-[0.9rem] text-gray-400">{{ formatDate(deposit.date) }}</h1>
            </div>
            <div class="text-right space-y-1">
              <h1 class="font-semibold text-white">
                +{{ deposit.amount }} {{ deposit.tokenSymbol }}
              </h1>
              <h1 class="text-sm text-gray-400">${{ deposit.usdAmount.toFixed(4) }}</h1>
              <h1 class="text-xs text-gray-500 capitalize">{{ deposit.status }}</h1>
            </div>
          </div>
        </UButton>

        <div v-if="deposits.length === 0" class="text-gray-400 text-center py-4">No deposits found.</div>
      </div>
    </section>

  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useDepositHistoryApi } from '~/composables/useDepositHistoryApi'

interface DepositUI {
  id: number
  amount: number
  tokenSymbol: string
  usdAmount: number
  date: string
  status: string
}

const deposits = ref<DepositUI[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

const { getUserDeposits } = useDepositHistoryApi()

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  return d.toLocaleString()
}

async function fetchDeposits() {
  loading.value = true
  error.value = null

  try {
    const response = await getUserDeposits()
    if (response.status !== 'success') throw new Error(response.message || 'Failed to fetch deposits')

    deposits.value = response.data.map((d: any) => ({
      id: d.id,
      amount: d.amount,
      tokenSymbol: d.tokenSymbol,
      usdAmount: d.usdValue ?? 0,
      date: d.createdAt,
      status: d.status.toLowerCase(),
    }))
  } catch (err: any) {
    console.error('Deposit fetch error:', err)
    error.value = err.message || 'Error fetching deposits'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchDeposits()
})
</script>

<style scoped>
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-thumb {
  background: #444;
  border-radius: 4px;
}
</style>
