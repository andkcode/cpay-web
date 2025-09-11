<template>
  <div class="flex flex-col mx-auto justify-center items-center">
    <!-- Top balance -->
    <section class="flex flex-col items-center justify-center w-full my-6">
      <div class="balance flex items-center justify-center">
        <UIcon name="pepicons-pop:dollar" class="text-gray-300" />
        <h1>
          {{ showBalance ? totalBalanceUsd.toFixed(2) : hidedBalance }}
        </h1>
        <UButton
          :icon="showBalance ? 'mdi:eye' : 'mdi:eye-off'"
          @click="toggleShowBalance"
          class="text-gray-300 cursor-pointer text-[1.5rem] bg-transparent hover:bg-transparent active:bg-transparent "
        />
      </div>
      <span class="text-gray-300 text-[1rem] flex flex-row">
        Total Balance in <CurrencyLink text="USD" />
      </span>
    </section>

    <!-- Actions -->
    <section class="flex flex-col items-center justify-center w-full">
      <div class="flex flex-row items-center justify-center gap-6">
        <!-- Deposit -->
        <button class="cursor-pointer flex flex-col items-center justify-center">
          <UButton
            to="/deposit"
            icon="ic:round-call-received"
            class="bg-blue-600 active:bg-blue-800 hover:bg-blue-800 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
          />
          <p class="mt-1 text-blue-600 font-semibold">Deposit</p>
        </button>

        <!-- Withdraw -->
        <button class="cursor-pointer flex flex-col items-center justify-center">
          <UButton
            icon="ic:round-call-made"
            to="/withdraw"
            class="bg-blue-600 active:bg-blue-800 hover:bg-blue-800 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
          />
          <p class="mt-1 text-blue-600 font-semibold">Withdraw</p>
        </button>

        <button class="cursor-pointer flex flex-col items-center justify-center">
          <UButton
            icon="material-symbols-light:history-rounded"
            to="/history"
            class="bg-blue-600 active:bg-blue-800 hover:bg-blue-800 cursor-pointer text-white rounded-full p-2 transition-colors duration-200"
          />
          <p class="mt-1 text-blue-600 font-semibold">History</p>
        </button>
      </div>
    </section>

    <!-- Asset list -->
    <CryptoAssets
      :showBalance="showBalance"
      :hidedBalance="hidedBalance"
      :balances="balances"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue"
import { useBalanceApi } from "~/composables/useBalanceApi"
import { useTokenApi } from "~/composables/useTokenApi"
import { useAuthApi } from '~/composables/useAuthApi'

const showBalance = ref(true)
const hidedBalance = "•••"


const { issueJwt } = useAuthApi()
const { getBalances } = useBalanceApi()
const { getAllTokens } = useTokenApi()

const balances = ref(null)
const tokens = ref(null)

onMounted(async () => {
  await issueJwt()
  const res = await getBalances()
  console.log(res.data)
  balances.value = res.data
  tokens.value = await getAllTokens()
})
// Compute total balance (available + locked)
const totalBalanceUsd = computed(() => {
  if (!balances.value || !tokens.value) return 0

  const available = Object.entries(balances.value.available).reduce(
    (acc, [symbol, val]) => {
      const token = tokens.value.find(t => t.symbol === symbol)
      const price = token?.price || 0
      return acc + (Number(val) * price)
    }, 
    0
  )

  const locked = Object.entries(balances.value.locked).reduce(
    (acc, [symbol, val]) => {
      const token = tokens.value.find(t => t.symbol === symbol)
      const price = token?.price || 0
      return acc + (Number(val) * price)
    },
    0
  )

  return available
})

function toggleShowBalance() {
  showBalance.value = !showBalance.value
}
</script>
