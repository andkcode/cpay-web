<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <!-- Search Bar -->
    <section class="flex flex-col items-center w-full mb-2">
      <h2
        class="text-base font-semibold flex self-start uppercase text-[#9b9b9b] pb-4"
      >
        {{ $t('depositCrypto') }}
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
          class="w-full text-white py-3 outline-none"
        />
      </div>
    </section>

    <!-- Loading State -->
    <div
      v-if="isLoadingTokens || isLoadingBalances"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="tokenError || balanceError" class="text-red-500 text-center py-4">
      {{ tokenError || balanceError }}
    </div>

    <!-- Coin List -->
    <section v-else class="flex flex-col w-full">
      <div
        v-for="token in filteredTokens"
        :key="token.symbol"
        class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors"
        @click="handleTokenSelect(token)"
      >
        <img :src="token.imageDataUrl" alt="" class="w-10 h-10 rounded-full" />

        <div
          class="flex flex-1 justify-between items-center border-b border-[#313131] py-3 group"
        >
          <div>
            <p class="font-semibold">{{ token.symbol }}</p>
            <p class="text-[#9b9b9b] text-sm">{{ token.name }}</p>
          </div>
          <div
            class="flex flex-col items-end group-hover:bg-blue-700 rounded-full duration-200 transition-colors group-active:bg-blue-800"
          >
            <UIcon
              name="iconamoon:arrow-right-2"
              class="text-gray-400 text-[1.3rem] py-2 px-2 rounded-full duration-200 group-hover:text-white group-active:text-white"
            />
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Spinner from '@/components/Spinner.vue'
import { useBalanceApi } from '@/composables/useBalanceApi'
import { useTokenApi } from '@/composables/useTokenApi'

const router = useRouter()
const search = ref('')
const isFocused = ref(false)
const selectedToken = ref(null)

// ✅ Подключаем API через composables
const {
  getBalances,
  balances,
  getError: getBalanceError,
  isLoading: isLoadingBalances,
} = useBalanceApi()

const {
  getAllTokens,
  tokens,
  isLoadingTokens,
  isLoadingChains,
  getTokenMap,
  getTokenById,
} = useTokenApi()

// Локальные ошибки
const tokenError = ref('')
const balanceError = ref('')

// Загружаем данные при монтировании
onMounted(async () => {
  try {
    await Promise.all([getBalances(), getAllTokens()])
  } catch (err: any) {
    console.error('Failed to load data:', err)
    tokenError.value = err?.message || 'Failed to load tokens'
  }

  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => router.push('/'))
  }
})

// Ошибки и загрузка из composables
const isLoadingBalancesComputed = computed(() => isLoadingBalances())
const tokenErrorComputed = computed(() => tokenError.value)
const balanceErrorComputed = computed(() => getBalanceError())

// ✅ Фильтрация токенов
const filteredTokens = computed(() => {
  if (!tokens.value) return []
  if (!search.value) return tokens.value

  return tokens.value.filter(
    (t) =>
      t.symbol.toLowerCase().includes(search.value.toLowerCase()) ||
      t.name.toLowerCase().includes(search.value.toLowerCase())
  )
})

// ✅ Переход к выбору сети
const handleTokenSelect = (token) => {
  selectedToken.value = token
  router.push({
    path: '/deposit/chain',
    query: { token: token.symbol },
  })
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
