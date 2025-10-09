<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <!-- Search Bar -->

    <section class="flex flex-col items-center w-full mb-2">
      <h2
        class="text-base font-semibold uppercase flex self-start text-[#9b9b9b] pb-4"
      >
        {{ $t('withdrawCrypto') }}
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
    <div
      v-if="loading"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Coin List -->
    <section class="flex flex-col w-full">
      <div
        v-for="token in filteredAssets"
        :key="token.symbol"
        class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors"
        @click="selectToken(token)"
      >
        <img
          :src="token.imageDataUrl"
          alt="token"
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
              {{ balances?.[token.symbol] || 0 }} {{ token.symbol }}
            </p>
            <p class="text-[#9b9b9b] text-sm">
              ${{
                formatTwoDigits((balances?.[token.symbol] || 0) * token.price)
              }}
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useTokenApi } from '@/composables/useTokenApi'
import { useBalanceApi } from '@/composables/useBalanceApi'
import { useWithdrawalApi } from '@/composables/useWithdrawalApi'

const router = useRouter()
const search = ref('')
const isFocused = ref(false)
const tokens = ref<Token[]>([])
const balances = ref(null)
const loading = ref(true)
const { getAllTokens } = useTokenApi()
const { getBalances } = useBalanceApi()

declare global {
  interface Window {
    Telegram: any
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const balanceRes = await getBalances()
    balances.value = balanceRes.data?.available || {}

    const allTokens = await getAllTokens()
    tokens.value = allTokens || []
    loading.value = false
  } catch (error) {
    console.error('Failed to fetch data:', error)
  }

  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => {
      router.push('/')
    })
  }
})

const filteredAssets = computed(() => {
  if (!tokens.value) return []

  const uniqueTokens = tokens.value.reduce((acc, token) => {
    if (!acc.has(token.symbol)) {
      acc.set(token.symbol, {
        ...token,
        available: balances.value[token.symbol] || 0,
        price: token.price || 0,
        icon: token.imageDataUrl || '',
        changePrice: token.changePrice || 0,
      })
    }
    return acc
  }, new Map())

  let filtered = Array.from(uniqueTokens.values())

  if (search.value) {
    const query = search.value.toLowerCase()
    filtered = filtered.filter((t) => {
      const query = search.value.toLowerCase()
      const symbol = t.symbol.toLowerCase()
      const name = t.name.toLowerCase()

      if (symbol === query) return true

      if (symbol.startsWith(query)) return true

      if (name.includes(query)) return true

      return false
    })
  }

  filtered.sort((a, b) => b.available * b.price - a.available * a.price)

  return filtered
})

const formatTwoDigits = (num: number) => {
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

async function selectToken(token: Token) {
  router.push({
    path: '/withdraw/chain',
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
