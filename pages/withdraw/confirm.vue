<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">
    <!-- Loading State -->
    <div
      v-if="isLoading"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="hasError" class="text-red-500 text-center py-4">
      {{ errorMessage }}
    </div>

    <!-- Confirmation Content -->
    <section v-else class="w-full rounded-lg flex flex-col space-y-4">
      <!-- Total Amount -->
      <div class="flex flex-row items-center space-x-3 relative">
        <img
          :src="getTokenIcon(token.symbol)"
          alt="token"
          class="w-10 h-10 rounded-full"
        />
        <div class="">
          <p class="text-sm text-[#9b9b9b]">{{ $t('totalAmount') }}</p>
          <p class="font-semibold">
            {{ fullAmount }} {{ token.symbol }} (${{
              fullAmount * token.price
            }})
          </p>
        </div>
        <div
          class="absolute left-[1.1rem] top-14 bg-[#2c2c2c] w-1 h-14 rounded"
        ></div>
        <div
          class="absolute left-[1.7rem] top-[6.25rem] rotate-90 bg-[#2c2c2c] w-1 h-5 rounded"
        ></div>
      </div>
      <!-- Fee -->
      <div class="flex relative justify-between items-center pl-15 pt-4">
        <div>
          <p class="text-sm text-[#9b9b9b]">{{ $t('fee') }}</p>
          <p class="font-semibold">
            {{ token.withdrawalFee }} {{ token.symbol }} (${{
              token?.withdrawalFee * token.price
            }})
          </p>
        </div>
        <div
          class="absolute left-[1.1rem] top-18 bg-[#2c2c2c] w-1 h-14 rounded"
        ></div>
        <div
          class="absolute left-[1.7rem] top-[7.25rem] rotate-90 bg-[#2c2c2c] w-1 h-5 rounded"
        ></div>
      </div>

      <!-- Sending Amount -->
      <div class="flex justify-between items-center pl-15 pt-4 pb-2">
        <div>
          <p class="text-sm text-[#9b9b9b]">{{ $t('sending') }}</p>
          <p class="font-semibold">
            {{ withdrawAmount }} {{ token.symbol }} (${{
              withdrawAmount * token.price
            }})
          </p>
        </div>
      </div>

      <!-- Network -->
      <div class="flex items-center space-x-3">
        <img
          :src="getChainIcon(chain.name)"
          alt="chain"
          class="w-9 h-9 rounded-full"
        />
        <div>
          <p class="text-sm text-[#9b9b9b]">{{ $t('network') }}</p>
          <p class="font-semibold">{{ chain.fullName }} ({{ chain.name }})</p>
        </div>
      </div>

      <!-- Address -->
      <div class="flex items-center space-x-3">
        <div
          class="w-9 h-9 flex items-center justify-center bg-blue-600 rounded-full"
        >
          <UIcon name="ic:round-call-received" class="text-white text-xl" />
        </div>
        <div class="flex flex-col items-start justify-between w-full">
          <p class="text-sm text-[#9b9b9b]">{{ $t('to') }}</p>
          <div class="flex flex-row items-center justify-between w-full overflow-hidden">
            <p class="font-semibold text-blue-700">{{ toAddress }}</p>
            <Transition name="fade-scale" mode="out-in">
              <UIcon
                :key="copy"
                :name="copy ? 'fluent-mdl2:accept-medium' : 'ci:copy'"
                class="w-5 h-5 cursor-pointer duration-200 transition-transform text-[#9b9b9b]"
                @click="copyToClipboard"
              />
            </Transition>
            </div>
        </div>
      </div>
    </section>

    <!-- Confirm Button -->
    <button
      @click="confirmWithdraw"
      class="bottom-2 w-[calc(100%-2rem)] cursor-pointer fixed rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
      :disabled="isLoading"
      :class="{ 'opacity-50 cursor-not-allowed': isLoading }"
    >
      {{ $t('confirm') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, Transition } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useWithdrawalStore } from '@/stores/useWithdrawalStore'
import { useTokenStore } from '@/stores/useTokenStore'

// ---------- STATE ----------

// ---------- STORES ----------
const route = useRoute()
const router = useRouter()
const withdrawalStore = useWithdrawalStore()
const tokenStore = useTokenStore()
let copy = ref(false)

const { withdrawalError, isLoadingList, isProcessing } = storeToRefs(withdrawalStore)
const { createWithdrawal } = withdrawalStore
const { getTokenIcon, getChainIcon } = tokenStore

// ---------- DATA ----------
const chain = computed(() => {
  const key = String(route.params.chain || route.query.chain || '')
  return tokenStore.chainMap[key]
})

const token = computed(() => {
  const symbol = String(route.params.token || route.query.token || '')
  return tokenStore.getTokenBySymbol(symbol)
})

const toAddress = computed(() => {
  return String(route.query.toAddress || '')
})

const withdrawAmount = computed(() => {
  return Number(route.query.amount || '')
})

// ---------- METHODS ----------

const fullAmount = computed(() => {
  return withdrawAmount.value + token.value.withdrawalFee
})

const confirmWithdraw = async () => {
  if (!token.value || !chain.value || !toAddress.value || !withdrawAmount.value) return

  try {
    // Create withdrawal and wait for response
    const newWithdrawal = await createWithdrawal(
      token.value.symbol,
      chain.value.name,
      withdrawAmount.value,
      toAddress.value
    )

    // Only redirect if we got a valid response
    if (newWithdrawal && newWithdrawal.id) {
      router.push({
        path: '/withdraw/success',
        query: {
          withdrawalData: JSON.stringify({
            id: newWithdrawal.id,
            token: newWithdrawal.tokenSymbol,
            chain: newWithdrawal.chainName,
            toAddress: newWithdrawal.toAddress,
            amount: newWithdrawal.amount,
            status: newWithdrawal.status,
            txHash: newWithdrawal.txHash || null,
            createdAt: newWithdrawal.createdAt,
          }),
        },
      })
    }
  } catch (err) {
    console.error('[Withdrawal] Failed to create withdrawal:', err)
    // Optionally set an error state here
    withdrawalError.value = err?.message || 'Withdrawal failed'
  }
}

const copyToClipboard = async () => {
  try {
    // Try copying to clipboard
    await navigator.clipboard.writeText(toAddress.value)

    // Optional haptic feedback (mobile-friendly)
    if (navigator.vibrate) navigator.vibrate(80)

    // Show success icon
    copy.value = true

    // Revert icon after 1 second
    setTimeout(() => {
      copy.value = false
    }, 1000)

  } catch (err) {
    console.error('Failed to copy:', err)
    // Fallback for older browsers or denied permissions
    const textarea = document.createElement('textarea')
    textarea.value = toAddress.value
    document.body.appendChild(textarea)
    textarea.select()
    try {
      document.execCommand('copy')
      copy.value = true
      setTimeout(() => {
        copy.value = false
      }, 1000)
    } catch (fallbackError) {
      console.error('Fallback copy failed:', fallbackError)
    } finally {
      document.body.removeChild(textarea)
    }
  }
}


// ---------- COMPUTED ----------
const isLoading = computed(() => isLoadingList.value || isProcessing.value)
const hasError = computed(() => !!withdrawalError.value)
const errorMessage = computed(() => withdrawalError.value || 'Unknown error')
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

.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.3s ease;
}

.fade-scale-enter-from {
  opacity: 0;
  transform: scale(0.8);
}

.fade-scale-enter-to {
  opacity: 1;
  transform: scale(1);
}

.fade-scale-leave-from {
  opacity: 1;
  transform: scale(1);
}

.fade-scale-leave-to {
  opacity: 0;
  transform: scale(1.2);
}
</style>
