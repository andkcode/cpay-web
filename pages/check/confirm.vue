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
          class="w-11 h-11 rounded-full"
        />
        <div class="">
          <p class="text-sm text-[#9b9b9b]">{{ $t('totalAmount') }}</p>
          <p class="font-semibold">
            {{ fullAmount }} {{ token.symbol }} (${{
              (fullAmount * token.price).toFixed(2)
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

      <!-- Check Amount -->
      <div class="flex justify-between items-center pl-15 pt-4 pb-2">
        <div>
          <p class="text-sm text-[#9b9b9b]">{{ $t('checkAmount') }}</p>
          <p class="font-semibold">
            {{ checkAmount }} {{ token.symbol }} (${{
              (checkAmount * token.price).toFixed(2)
            }})
          </p>
        </div>
      </div>

      <!-- Recipient Info -->
      <div class="flex items-center space-x-3">
        <div
          class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full"
        >
          <img
            class="rounded-full w-full h-full object-cover"
            :src="avatar"
            alt="User avatar"
            loading="lazy"
          />
        </div>
        <div class="flex flex-col items-start justify-between w-full">
          <p class="text-sm text-[#9b9b9b]">{{ $t('checkCreator') }}</p>
          <p class="font-semibold">@{{ telegramUsername }}</p>
        </div>
      </div>

      <!-- Note Section -->
      <div class="flex items-start space-x-3" v-if="note">
        <div
          class="w-10 h-10 flex items-center justify-center bg-blue-600 rounded-full"
        >
          <UIcon name="streamline-plump:description-remix" class="text-2xl" />
        </div>
        <div class="flex flex-col items-start max-w-[62rem] break-all whitespace-pre-wrap">
          <p class="text-sm text-[#9b9b9b]">{{ $t('note') }}</p>
          <p class="font-semibold">{{ note }}</p>
        </div>
      </div>

      <!-- Expiration Date -->
      <div class="flex items-center space-x-3">
        <div
          class="w-10 h-10 flex items-center justify-center bg-yellow-600 rounded-full"
        >
          <UIcon
            name="pajamas:expire"
            class="text-white text-xl"
          />
        </div>
        <div class="flex flex-col items-start justify-between w-full">
          <p class="text-sm text-[#9b9b9b]">{{ $t('expiresAt') }}</p>
          <p class="font-semibold">{{ expiresDate }}ㆍ24 Hours</p>
        </div>
      </div>
    </section>

    <!-- Confirm Button -->
    <button
      @click="confirmCheck"
      class="bottom-2 w-[calc(100%-2rem)] cursor-pointer fixed rounded-sm justify-center items-center bg-blue-600 border-gray-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors"
      :disabled="isLoading"
      :class="{ 'opacity-50 cursor-not-allowed': isLoading }"
    >
      {{ $t('confirmCheck') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useCheckStore } from '@/stores/useCheckStore'
import { useAuthStore } from '@/stores/useAuthStore'
import { useTokenStore } from '@/stores/useTokenStore'
import defaultAvatar from '@/public/avatar/default-avatar.png'

const now = ref(Date.now())

// ---------- STORES ----------
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const checkStore = useCheckStore()
const tokenStore = useTokenStore()

const { isCreating, createError } = storeToRefs(checkStore)
const { createCheck } = checkStore
const { user } = storeToRefs(authStore)
const { getTokenIcon } = tokenStore

// ---------- DATA ----------
const token = computed(() => {
  const symbol = String(route.params.token || route.query.token || '')
  return tokenStore.getTokenBySymbol(symbol)
})

const note = computed(() => {
  return String(route.query.note || '')
})

const checkAmount = computed(() => {
  return Number(route.query.amount || 0)
})

const fullAmount = computed(() => {
  return checkAmount.value
})

const telegramUsername = computed(() => {
  return user.value?.username || 'Unknown User'
})

const avatar = computed(() => {
  return user.value?.photo_url || defaultAvatar
})

const expiresDate = computed(() => {
  const date = new Date(now.value + 1 * 24 * 60 * 60 * 1000)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${year}-${month}-${day} ${hours}:${minutes}`
})

// ---------- METHODS ----------
const confirmCheck = async () => {
  if (!token.value || !checkAmount.value) {
    console.error('Missing token or amount')
    return
  }

  try {
    console.log('Creating check with:', {
      amount: checkAmount.value,
      tokenSymbol: token.value.symbol,
      note: note.value,
    })
    
    const newCheck = await createCheck({
      amount: checkAmount.value,
      tokenSymbol: token.value.symbol,
      note: note.value,
    })

    console.log('Check created successfully:', newCheck)

    if (newCheck && newCheck.publicId) {
      router.push({
        path: '/check/success',
        query: {
          checkData: JSON.stringify({
            publicId: newCheck.publicId,
            token: newCheck.token,
            amount: newCheck.amount,
            note: newCheck.note,
            creatorTelegramUsername: newCheck.creatorTelegramUsername,
            statusCheck: newCheck.statusCheck,
            createdAt: newCheck.createdAt,
            expiresAt: newCheck.expiresAt,
            type: 'create',
          }),
        },
      })
    } else {
      console.error('Invalid check response:', newCheck)
    }
  } catch (err) {
    console.error('[Check] Failed to create check:', err)
  }
}

onMounted(() => {
  const interval = setInterval(() => {
    now.value = Date.now()
  }, 1000) // update every second

  onUnmounted(() => clearInterval(interval))
})

// ---------- COMPUTED ----------
const isLoading = computed(() => isCreating.value)
const hasError = computed(() => !!createError.value)
const errorMessage = computed(() => createError.value || 'Unknown error')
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
</style>