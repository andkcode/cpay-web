<template>
  <div class="flex flex-col mx-auto items-center justify-center w-full max-w-md p-4">

    <!-- Search Bar -->
    <section class="flex flex-col items-center w-full mb-4">
      <h2 class="text-base font-bold flex self-start text-[#8b8b8b] py-4">WITHDRAW CURRENCY</h2>
      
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
        v-for="token in filteredTokens"
        :key="token.symbol"
        class="flex items-center gap-3 px-3 rounded-lg hover:bg-blue-600/20 active:bg-blue-800/20 cursor-pointer transition-colors"
        @click="selectToken(token)"
      >
        <img :src="token.icon" alt="" class="w-10 h-10 rounded-full" />

        <div class="flex flex-1 justify-between items-center border-b border-[#313131] py-4">
          <div>
            <p class="font-semibold">{{ token.symbol }}</p>
            <p class="text-gray-400 text-[0.8rem]">{{ token.name }}</p>
            <p class="text-gray-400 text-[0.8rem]">
              Available: {{ token.available }} | Locked: {{ token.locked }}
            </p>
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

    <!-- Withdrawal Form -->
    <section v-if="selectedToken" class="mt-6 w-full p-4 border rounded-lg border-gray-700 bg-[#1f1f1f] flex flex-col gap-2">
      <h3 class="text-white font-bold mb-2">Withdraw {{ selectedToken.symbol }}</h3>

      <label class="text-gray-400">Select Chain</label>
      <select v-model="selectedChain" class="w-full p-2 rounded border border-gray-600 bg-black text-white">
        <option v-for="chain in chainsForToken" :key="chain.name" :value="chain.name">
          {{ chain.name }}
        </option>
      </select>

      <input
        v-model="withdrawAmount"
        type="text"
        placeholder="Amount to withdraw"
        class="w-full p-2 rounded border border-gray-600 bg-black text-white"
      />

      <input
        v-model="toAddress"
        type="text"
        placeholder="Destination address"
        class="w-full p-2 rounded border border-gray-600 bg-black text-white"
      />

      <button
        @click="submitWithdrawal"
        class="w-full mt-2 p-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-bold"
        :disabled="!selectedToken || !selectedChain || !withdrawAmount || !toAddress"
      >
        Withdraw
      </button>

      <p v-if="errorMessage" class="text-red-500 mt-2">{{ errorMessage }}</p>
      <p v-if="successMessage" class="text-green-500 mt-2">{{ successMessage }}</p>
    </section>

  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useWithdrawalApi, Token } from '~/composables/useWithdrawalApi';

const search = ref('');
const selectedToken = ref<Token | null>(null);
const selectedChain = ref<string | null>(null);
const withdrawAmount = ref('');
const toAddress = ref('');
const chainsForToken = ref<any[]>([]);
const errorMessage = ref('');
const successMessage = ref('');

// Initialize availableTokens as ref to avoid undefined errors
const availableTokens = ref<Token[]>([]);

const { getAllTokens, getChainsForToken, createWithdrawal } = useWithdrawalApi();

// Fetch tokens on mount
onMounted(async () => {
  try {
    const res = await getAllTokens();

    if (res.status === 'success' && res.data) {
      const available = res.data.available || {};
      const locked = res.data.locked || {};

      // Convert available + locked objects into an array
      availableTokens.value = Object.keys(available).map((symbol) => ({
        symbol,
        name: symbol,             // Use symbol as name if no other info
        icon: '',                  // Add icon URL if available
        available: available[symbol] ?? '0',
        locked: locked[symbol] ?? '0'
      }));
    } else {
      availableTokens.value = [];
      errorMessage.value = res.message || 'Failed to fetch tokens';
    }
  } catch (err) {
    availableTokens.value = [];
    errorMessage.value = 'Failed to fetch tokens';
    console.error(err);
  }
});



// Filter tokens by search
const filteredTokens = computed(() => {
  if (!search.value) return availableTokens.value;
  return availableTokens.value.filter(
    (t) =>
      t.symbol.toLowerCase().includes(search.value.toLowerCase()) ||
      t.name.toLowerCase().includes(search.value.toLowerCase())
  );
});

// Select token and fetch chains
async function selectToken(token: Token) {
  selectedToken.value = token;
  const res = await getChainsForToken(token.symbol);
  if (res.status === 'success') {
    chainsForToken.value = res.data;
  } else {
    chainsForToken.value = [];
    errorMessage.value = res.message || 'Failed to fetch chains';
  }
}

// Reset fields when token changes
watch(selectedToken, () => {
  selectedChain.value = null;
  withdrawAmount.value = '';
  toAddress.value = '';
  errorMessage.value = '';
  successMessage.value = '';
});

// Submit withdrawal
async function submitWithdrawal() {
  if (!selectedToken.value || !selectedChain.value) return;

  const res = await createWithdrawal(
    selectedToken.value.symbol,
    selectedChain.value,
    withdrawAmount.value,
    toAddress.value
  );

  if (res.status === 'success') {
    successMessage.value = 'Withdrawal submitted successfully!';
    errorMessage.value = '';
  } else {
    errorMessage.value = res.message || 'Withdrawal failed';
    successMessage.value = '';
  }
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
