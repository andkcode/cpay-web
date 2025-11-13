<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">
    <!-- Token Selection Modal -->
    <div
      v-if="!selectedToken"
      class="flex flex-col mx-auto items-center justify-center w-full"
    >
      <!-- Search Bar -->
      <section class="flex flex-col items-center w-full mb-2">
        <h2
          class="text-base font-semibold uppercase flex self-start text-[#9b9b9b] pb-4"
        >
          {{ $t('chooseCryptoCurrency') }}
        </h2>
        <div
          class="flex items-center border-2 w-full bg-transparent rounded-[0.7rem] border-[#2c2c2c] transition-all duration-200 focus-within:border-blue-600"
        >
          <UIcon
            name="iconamoon:search-fill"
            class="mx-4 text-[1.5rem] text-[#9b9b9b]"
          />
          <input
            v-model="search"
            type="text"
            @focus="isFocused = true"
            @blur="isFocused = false"
            :placeholder="isFocused ? '' : `${$t('searchCoin')}`"
            class="w-full text-white py-3 outline-none bg-transparent"
          />
        </div>
      </section>

      <!-- Loading State -->
      <div
        v-if="isLoading"
        class="flex flex-col items-center justify-center w-full my-6"
      >
        <Spinner />
        <span class="text-[#9b9b9b] mt-2">{{ $t('loading') }}</span>
      </div>

      <!-- Token List -->
      <section v-else class="flex flex-col w-full">
        <div
          v-for="token in filteredAssets"
          :key="token.symbol"
          class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors"
          @click="selectToken(token)"
        >
          <img
            :src="getTokenIcon(token.symbol)"
            :alt="token.symbol"
            class="w-10 h-10 rounded-full"
          />

          <div
            class="flex flex-1 justify-between items-center border-b hover:border-blue-600 duration-200 transition-colors active:border-blue-800 border-[#2c2c2c] py-3 group"
          >
            <div>
              <p class="font-semibold">{{ token.symbol }}</p>
              <p class="text-[#9b9b9b] text-sm">{{ token.name }}</p>
            </div>
            <div class="flex flex-col items-end rounded-full px-2">
              <p class="font-semibold">
                {{ formatTokenBalance(token.available) }} {{ token.symbol }}
              </p>
              <p class="text-[#9b9b9b] text-sm">
                ${{ formatTokenBalance(token.available * token.price) }}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useCheckStore } from '@/stores/useCheckStore'
import { useTokenStore } from '@/stores/useTokenStore'
import { useBalanceStore } from '@/stores/useBalanceStore'
import { formatTokenBalance } from '~/utils/formatFunctions'
import Spinner from '~/components/Spinner.vue'

// ---------- STATE ----------
const checkAmount = ref('')
const amountError = ref('')
const selectedToken = ref<Token | null>(null)
const search = ref<string>('')
const isFocused = ref<boolean>(false)

// ---------- STORES ----------
const router = useRouter()
const checkStore = useCheckStore()
const balanceStore = useBalanceStore()
const tokenStore = useTokenStore()

const { checksError } = storeToRefs(checkStore)
const { allTokens, isLoadingTokens, tokensError } = storeToRefs(tokenStore)
const { isLoadingBalances, balancesError } = storeToRefs(balanceStore)
const { getTokenIcon } = tokenStore
const { getBalanceItem, getAvailableBalance } = balanceStore

// ---------- COMPUTED ----------
const isLoading = computed(
  () => isLoadingTokens.value || isLoadingBalances.value
)

const filteredAssets = computed(() => {
  if (!allTokens.value) return []

  const assets = allTokens.value
    .map((token) => {
      const balance = getBalanceItem(token.symbol)
      return {
        ...token,
        available: balance ? balance.available : 0,
      }
    })
    .filter((token) => token.available > 0) 
    .sort((a, b) => b.available * b.price - a.available * a.price)

  // Apply search filter
  if (!search.value.trim()) return assets

  const searchLower = search.value.toLowerCase()
  return assets.filter(
    (token) =>
      token.name.toLowerCase().includes(searchLower) ||
      token.symbol.toLowerCase().includes(searchLower)
  )
})

// ---------- METHODS ----------
  const selectToken = (token: Token | null) => {
    if (!token?.symbol) return
    router.push({
      path: '/check/create',
      query: { token: token.symbol },
    })
  }

// ---------- LIFECYCLE ----------
onMounted(async () => {
  try {
    await Promise.all([
      tokenStore.fetchTokens(),
      balanceStore.fetchBalances(),
    ])
  } catch (error) {
    console.error('Failed to fetch assets:', error)
  }
})

watch(allTokens, async (newTokens) => {
  if (newTokens?.length && !balanceStore.hasBalances) {
    await balanceStore.fetchBalances()
  }
}, { deep: true })

</script>

<style scoped>
input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
input[type='number'] {
  -moz-appearance: textfield;
}

/* Custom scrollbar */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-thumb {
  background: #444;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #555;
}
</style>