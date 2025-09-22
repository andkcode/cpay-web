<template>
  <div class="flex flex-col min-h-screen bg-black text-white">
    <!-- Header -->
    <header class="flex items-center px-4 py-3 border-b border-[#2c2c2c]">
      <button @click="router.back()" class="text-xl mr-3">←</button>
      <h2 class="font-semibold text-lg">Crypto Bot</h2>
    </header>

    <!-- Content -->
    <main class="flex flex-col flex-1 px-4 py-6 space-y-6">
      <!-- Total -->
      <div class="flex justify-between items-center">
        <div class="flex items-center space-x-3">
          <img :src="tokenImage" alt="token" class="w-9 h-9 rounded-full" />
          <div>
            <p class="text-sm text-[#9b9b9b]">Total amount</p>
            <p class="font-semibold">
              {{ formatBalance(totalAmount) }} {{ token }} (${{ formatBalance(totalAmount * tokenPrice) }})
            </p>
          </div>
        </div>
      </div>

      <!-- Fee -->
      <div class="flex justify-between items-center border-l-2 border-[#2c2c2c] pl-4">
        <div>
          <p class="text-sm text-[#9b9b9b]">Fee</p>
          <p class="font-semibold">
            {{ formatBalance(withdrawalFee) }} {{ token }} (${{ formatBalance(withdrawalFee * tokenPrice) }})
          </p>
        </div>
      </div>

      <!-- Sending -->
      <div class="flex justify-between items-center border-l-2 border-[#2c2c2c] pl-4">
        <div>
          <p class="text-sm text-[#9b9b9b]">Sending</p>
          <p class="font-semibold">
            {{ formatBalance(amount) }} {{ token }} (${{ formatBalance(amount * tokenPrice) }})
          </p>
        </div>
      </div>

      <!-- Network -->
      <div class="flex justify-between items-center">
        <div class="flex items-center space-x-3">
          <img :src="chainImage" alt="chain" class="w-9 h-9 rounded-full" />
          <div>
            <p class="text-sm text-[#9b9b9b]">Network</p>
            <p class="font-semibold">{{ chainFullName }}</p>
          </div>
        </div>
      </div>

      <!-- Address -->
      <div class="flex items-center space-x-3">
        <div class="w-9 h-9 flex items-center justify-center bg-red-600 rounded-full">
          <UIcon name="mingcute:arrow-right-line" class="text-white text-xl" />
        </div>
        <div class="break-all">
          <p class="text-sm text-[#9b9b9b]">To</p>
          <p class="font-semibold text-red-500">{{ address }}</p>
        </div>
      </div>
    </main>

    <!-- Confirm Button -->
    <footer class="p-4">
      <button
        @click="submitWithdrawal"
        class="w-full bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-semibold py-3 rounded-md transition"
      >
        Confirm
      </button>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { ref } from 'vue'
import { useWithdrawalApi } from '~/composables/useWithdrawalApi'

const route = useRoute()
const router = useRouter()
const { createWithdrawal } = useWithdrawalApi()

// Get query params passed from previous page
const token = route.query.token as string
const name = route.query.name as string
const chain = route.query.chain as string
const chainFullName = route.query.chainFullName as string
const amount = Number(route.query.amount)
const address = route.query.address as string
const withdrawalFee = Number(route.query.fee)
const tokenPrice = Number(route.query.price)
const tokenImage = route.query.tokenImage as string || ''
const chainImage = route.query.chainImage as string || ''

// Total = sending + fee
const totalAmount = amount + withdrawalFee

const formatBalance = (value: number, maxDecimals = 8): string => {
  const [integer, decimal] = value.toString().split(".")
  const formattedInteger = Number(integer).toLocaleString("en-US")
  if (!decimal || Number(decimal) === 0) return formattedInteger
  return formattedInteger + "." + decimal.slice(0, maxDecimals)
}

const submitWithdrawal = async () => {
  try {
    const res = await createWithdrawal(token, chain, amount.toString(), address)
    if (res.status === 'success') {
      router.push('/withdraw/success')
    } else {
      alert(res.message || 'Withdrawal failed')
    }
  } catch (err) {
    alert('Error while processing withdrawal')
  }
}
</script>
