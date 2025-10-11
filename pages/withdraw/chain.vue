<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <!-- Header -->
    <section class="flex flex-col items-center w-full mb-2">
      <h2
        class="text-base font-semibold uppercase flex self-start text-[#9b9b9b]"
      >
        {{ $t('chooseNetwork') }}
      </h2>
    </section>

    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="errorMessage" class="text-red-500 text-center py-4">
      {{ $t(errorMessage) }}
    </div>

    <!-- Chain List -->
    <section v-else class="flex flex-col w-full overflow-y-auto">
      <div
        v-for="chain in filteredChains"
        :key="chain.id"
        class="flex items-center gap-3 rounded-lg cursor-pointer transition-colors group"
        @click="selectChain(chain)"
      >
        <!-- Chain Icon -->
        <img
          :src="chain.imageDataUrl || '/images/default-chain.png'"
          :alt="chain.name"
          class="w-10 h-10 rounded-full"
        />

        <!-- Chain Row -->
        <div
          class="flex flex-1 justify-between items-center border-b border-[#313131] py-3 group"
        >
          <div>
            <p class="font-semibold">{{ chain.fullName }}</p>
            <p class="text-gray-400 text-[0.8rem]">{{ chain.name }}</p>
          </div>
          <div
            class="flex flex-col items-end group-hover:bg-blue-600 rounded-full duration-200 transition-colors group-active:bg-blue-800"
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
import { useRoute, useRouter } from 'vue-router'
import Spinner from '@/components/Spinner.vue'

// ✅ composables через Pinia store
import { useWithdrawalApi } from '@/composables/useWithdrawalApi'
import { useBalanceApi } from '@/composables/useBalanceApi'
import { useTokenApi } from '@/composables/useTokenApi'

// === Router + state ===
const route = useRoute()
const router = useRouter()

// === Composables ===
const { getChainsForToken, isLoading, errorMessage, chains } = useWithdrawalApi()
const { getBalances } = useBalanceApi()
const { getAllTokens } = useTokenApi()

// === Local reactive vars ===
const token = ref('')
const balance = ref(0)
const minWithdrawal = ref(0)
const search = ref('')

// === Telegram integration ===
declare global {
  interface Window {
    Telegram: any
  }
}

// === Lifecycle ===
onMounted(async () => {
  try {
    const tokenSymbol = route.query.token as string
    if (!tokenSymbol) {
      router.push('/withdraw')
      return
    }

    token.value = tokenSymbol

    // Получить токены (для minWithdrawal)
    const tokens = await getAllTokens()
    const tokenData = tokens.find((t) => t.symbol === tokenSymbol)
    if (tokenData) {
      minWithdrawal.value = tokenData.minWithdrawal || 0
    }

    // Балансы
    const balanceRes = await getBalances()
    if (balanceRes.success) {
      balance.value = balanceRes.data.available[tokenSymbol] || 0
    }

    // Цепочки
    await getChainsForToken(tokenSymbol)
  } catch (err) {
    console.error('❌ Failed to fetch data:', err)
  }

  // Telegram WebApp
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => {
      router.back()
    })
  }
})

// === Chain selection logic ===
const selectChain = (chain) => {
  if (balance.value < minWithdrawal.value) {
    router.push({
      path: '/withdraw/not-enough-balance',
      query: {
        token: token.value,
        chain: chain.name,
      },
    })
    return
  }

  router.push({
    path: '/withdraw/address',
    query: {
      token: token.value,
      chain: chain.name,
    },
  })
}

// === Computed filtered list ===
const filteredChains = computed(() =>
  chains.value.filter((chain) =>
    chain.name.toLowerCase().includes(search.value.toLowerCase())
  )
)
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
