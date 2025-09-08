<template>
  <div class="flex flex-col items-center justify-start w-full p-4 bg-black min-h-screen text-white">
    <!-- Top Section with Logo and Amount -->
    <div class="flex flex-col items-center justify-center py-6 w-full bg-gray-900 rounded-xl shadow-md">
      <div class="w-16 h-16 flex items-center justify-center rounded-full bg-yellow-500 mb-4">
        <!-- Binance logo -->
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" class="w-8 h-8 text-white">
          <path fill="currentColor" d="M...Z"/>
        </svg>
      </div>
      <h2 class="text-lg font-bold mb-1">Paid an invoice</h2>
      <h1 class="text-2xl font-bold mb-1">{{ selectedTx.amount }} {{ selectedTx.token }}</h1>
      <p class="text-gray-400">{{ selectedTx.usdAmount }} ₽</p>
    </div>

    <!-- Transaction Details -->
    <div class="flex flex-col w-full mt-6 space-y-4">
      <div class="flex justify-between bg-gray-800 p-4 rounded-lg shadow">
        <div class="flex flex-col">
          <span class="text-gray-400 text-sm">ID</span>
          <span class="text-white font-bold">{{ selectedTx.id }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-gray-400 text-sm">Date</span>
          <span class="text-white font-bold">{{ formatDate(selectedTx.date) }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-gray-400 text-sm">To</span>
          <span class="text-white font-bold">{{ selectedTx.address }}</span>
        </div>
      </div>
    </div>

    <button class="mt-8 w-full py-3 bg-red-600 text-white rounded-lg font-bold" @click="$router.back()">Back</button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

interface TransactionUI {
  id: string
  amount: string
  token: string
  usdAmount: string
  date: string
  address: string
}

// Example selected transaction (replace with your API data)
const selectedTx = ref<TransactionUI>({
  id: '#IV31947429',
  amount: '-0.00005905',
  token: 'BNB',
  usdAmount: '4.28',
  date: '2025-08-18T21:12:00Z',
  address: 'Bughouse Waxwing App'
})

function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  const day = d.getDate()
  const month = d.toLocaleString('en-US', { month: 'short' })
  const hours = d.getHours().toString().padStart(2, '0')
  const minutes = d.getMinutes().toString().padStart(2, '0')
  return `${day} ${month} ${hours}:${minutes}`
}
</script>

<style scoped>
</style>
