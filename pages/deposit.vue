<template>
  <div class="flex flex-col mx-auto items-center justify-center w-full max-w-md p-4">

    <!-- Search Bar -->
    <section class="flex flex-col items-center w-full mb-4">
      <h2 class="text-base font-bold flex self-start text-[#8b8b8b] py-4">DEPOSIT CURRENCY</h2>
      
      <div class="flex items-center border-2 w-full bg-transparent rounded-[0.7rem] border-[#464646] transition-all duration-200 focus-within:border-blue-600">
        <UIcon name="iconamoon:search-fill" class="mx-4 text-[1.5rem] text-[#8b8b8b]" />
        <input
          v-model="search"
          type="text"
          placeholder="Search coin"
          class="w-full text-white py-3 outline-none"
        />
      </div>
    </section>

    <!-- Coin List -->
    <section class="flex flex-col w-full overflow-y-auto max-h-[400px]">
      <div
        v-for="token in tokens"
        :key="token.symbol"
        class="flex items-center gap-3 px-3 rounded-lg hover:bg-blue-600/20 active:bg-blue-800/20 cursor-pointer transition-colors"
        @click="selectToken(token)"
      >
        <img :src="token.icon" alt="" class="w-10 h-10 rounded-full" />

        <div class="flex flex-1 justify-between items-center border-b border-[#313131] py-4">
          <div>
            <p class="font-semibold">{{ token.symbol }}</p>
            <p class="text-gray-400 text-[0.8rem]">{{ token.name }}</p>
          </div>
          <svg
            class="w-5 h-5 text-gray-500"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </section>

    <!-- Deposit Address -->
    <section v-if="selectedToken" class="mt-6 w-full p-4 border rounded-lg border-gray-700 bg-[#1f1f1f]">
      <h3 class="text-white font-bold mb-2">Deposit Address for {{ selectedToken.symbol }}</h3>
      <div v-if="loading" class="text-gray-400">Loading...</div>
      <div v-else-if="error" class="text-red-500">{{ error }}</div>
      <div v-else class="text-green-400 break-all">{{ depositAddress }}</div>
    </section>

  </div>
</template>


<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useFullDepositApi } from '~/composables/useDepositApi'

const tokens = ref([])
const selectedToken = ref(null)
const depositAddress = ref('')
const loading = ref(false)
const error = ref('')

const { getAllTokens, getDepositForToken } = useFullDepositApi()

onMounted(async () => {
  const res = await getAllTokens()
  if (res.status === 'success') tokens.value = res.data
})

const selectToken = async (token) => {
  selectedToken.value = token
  loading.value = true
  error.value = ''
  depositAddress.value = ''

  const res = await getDepositForToken(token.symbol)
  if (res.status === 'success') {
    depositAddress.value = res.data
  } else {
    error.value = res.message
  }

  loading.value = false
}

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
