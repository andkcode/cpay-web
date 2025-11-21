<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">
    <!-- Loading State -->
    <div v-if="isLoading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="hasError" class="text-red-500 text-center py-4">
      {{ errorMessage }}
    </div>

    <!-- Main Content -->
    <section v-else class="w-full rounded-lg flex flex-col space-y-4">
      <!-- Header -->
      <UButton
        class="flex bg-transparent cursor-pointer hover:bg-transparent active:bg-transparent px-0 py-0 text-white flex-row items-center justify-between w-full"
        to="/invoice/choose"
      >
        <div class="flex flex-row items-start justify-center">
          <img
            :src="getTokenIcon(token?.symbol)"
            :alt="token?.symbol"
            class="w-10 rounded-full h-10 mr-4"
          />
          <div class="flex flex-col space-y-0.5 items-start justify-center">
            <h3 class="text-white font-semibold">{{ token?.name }}</h3>
            <div class="flex justify-center">
              <p class="flex items-center gap-1 text-blue-600 text-sm">
                {{ $t('changeAsset') }}
                <UIcon name="mingcute:right-line" class="text-[0.8rem]" />
              </p>
            </div>
          </div>
        </div>
      </UButton>

      <div class="space-y-6 mt-2 mb-2">
        <!-- Amount input -->
        <div class="w-full space-y-6">
          <div class="space-y-2">
            <div
              class="relative w-full items-center justify-center rounded-[0.8rem] border-2 transition-all duration-200"
              :class="amountInputClass"
            >
              <input
                v-model="invoiceAmount"
                type="text"
                placeholder=" "
                id="amount"
                class="peer w-full py-2.5 px-4 outline-none bg-transparent"
                @input="validateInvoiceAmount"
                @paste="validateInvoiceAmount"
              />
              <label
                for="amount"
                class="absolute left-4 top-2.5 text-sm transition-all peer-placeholder-shown:top-2.5 peer-focus:left-3 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#9b9b9b] peer-focus:top-[-0.55rem] peer-focus:px-1 peer-focus:bg-[#1d1d1d] peer-focus:font-semibold peer-focus:text-xs peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:bg-[#1d1d1d] peer-[&:not(:placeholder-shown)]:left-3 peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:text-[#9b9b9b] peer-[&:not(:placeholder-shown)]:font-semibold"
              >
                {{ $t('amountLower') }} {{ token?.symbol }}
              </label>
            </div>
            <p v-if="amountError" class="text-red-500 text-sm px-4">
              {{ amountError }}
            </p>
          </div>
          <UButton 
            @click="showDescription = true" 
            v-if="!showDescription"
            class="bg-transparent font-semibold cursor-pointer hover:bg-transparent active:bg-transparent px-0 py-0 text-blue-600"
            :label="$t('addDescription')"
            icon="ic:round-plus" 
          />
          
          <div class="space-y-2" v-if="showDescription">
            <div
              class="relative w-full rounded-[0.8rem] border-2 transition-all duration-200"
              :class="descriptionClass"
            >
              <textarea
                v-model="description"
                autoresize
                rows="6"
                maxrows="10"
                placeholder=" "
                id="description"
                name="description"
                class="peer w-full py-2.5 px-4 bg-transparent outline-none resize-none"
              />
              <label
                for="description"
                class="absolute left-4 top-2.5 text-sm transition-all peer-placeholder-shown:top-2.5 peer-focus:left-3 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#9b9b9b] peer-focus:top-[-0.55rem] peer-focus:px-1 peer-focus:bg-[#1d1d1d] peer-focus:font-semibold peer-focus:text-xs peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:bg-[#1d1d1d] peer-[&:not(:placeholder-shown)]:left-3 peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:text-[#9b9b9b] peer-[&:not(:placeholder-shown)]:font-semibold"
              >
                {{ $t('description') }}
              </label>
            </div>
            <p v-if="descriptionError" class="text-red-500 text-sm px-4">
              {{ descriptionError }}
            </p>
            
            <!-- Remove Description Button (OUTSIDE the modal) -->
            <div class="flex justify-end">
              <UButton
                @click="!description.trim() ? removeDescription() : (modalRef = true)"
                class="bg-transparent justify-self-end font-semibold cursor-pointer hover:bg-blue-700 active:bg-blue-700 transition-colors rounded-sm duration-200 px-2 py-2 bg-blue-600 text-white"
                :label="$t('removeDescription')"
                icon="material-symbols:delete-outline" 
              />
            </div>
          </div>
        </div>
      </div>

      <p v-if="createError" class="text-red-500 text-sm">{{ createError }}</p>
    </section>

    <!-- Modal for confirming description removal -->
    <UModal v-model:open="modalRef"
      title="Are you sure you want to remove your description?"
      description="Seems like you have something here..."
      :close="{
        color: 'neutral',
        variant: 'outline',
        class: 'rounded-full cursor-pointer'
      }"
    scrollable
    >
    <template #body>
      <Placeholder class="flex items-center justify-between space-x-6 flex-row">
        <UButton label="Close" @click="closeModal" class="cursor-pointer px-2 py-2 text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-700"/>
        <UButton label="Remove" class="cursor-pointer px-2 py-2 bg-red-600 hover:bg-red-700 active:bg-red-700 text-white" @click="removeDescription" />
      </Placeholder>
      </template>
    </UModal>

    <!-- Continue Button -->
    <button
      @click="confirmInvoice"
      class="bottom-2 w-[calc(100%-2rem)] cursor-pointer fixed rounded-sm justify-center items-center bg-blue-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
      :disabled="!isValid || isCreatingInvoice"
    >
      {{ isCreatingInvoice ? $t('creating') : $t('continue') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useInvoiceStore } from '@/stores/useInvoiceStore'
import { useTokenStore } from '@/stores/useTokenStore'

// ---------- STATE ----------
const invoiceAmount = ref('')
const description = ref('')
const descriptionError = ref('')
const amountError = ref('')
const showDescription = ref(false)
const modalRef = ref(false)

// ---------- METHODS ----------
const closeModal = () => {
  modalRef.value = false
}

const removeDescription = () => {
  description.value = ''
  showDescription.value = false
  modalRef.value = false
}

// ---------- STORES ----------
const route = useRoute()
const router = useRouter()
const invoiceStore = useInvoiceStore()
const tokenStore = useTokenStore()

// Extract reactive refs from store
const { isCreating: isCreatingInvoice, createError } = storeToRefs(invoiceStore)
const { getTokenIcon } = tokenStore

// ---------- COMPUTED ----------
const token = computed(() => {
  const symbol = String(route.params.token || route.query.token || '')
  return tokenStore.getTokenBySymbol(symbol)
})

const isLoading = computed(() => {
  // Add any additional loading states if needed
  return false
})

const hasError = computed(() => {
  return !token.value
})

const errorMessage = computed(() => {
  if (!token.value) return 'Invalid token selected'
  return createError.value || 'Unknown error'
})

const isValid = computed(() => {
  const amount = Number(invoiceAmount.value)
  return (
    token.value &&
    !isNaN(amount) &&
    amount > 0 &&
    !amountError.value &&
    !isCreatingInvoice.value
  )
})

const amountInputClass = computed(() =>
  amountError.value ? 'border-red-500' : 'border-[#2c2c2c] focus-within:border-blue-600'
)

const descriptionClass = computed(() =>
  descriptionError.value
    ? 'border-red-500'
    : 'border-[#2c2c2c] focus-within:border-blue-600'
)

// ---------- METHODS ----------
const validateInvoiceAmount = () => {
  let raw = invoiceAmount.value

  // Always convert to string because input type=number may produce a number
  let value = String(raw).trim()

  // Replace commas with dots
  value = value.replace(',', '.')

  // Prevent invalid characters
  if (!/^\d*\.?\d*$/.test(value)) {
    amountError.value = 'Invalid characters in amount'
    return false
  }

  // Prevent multiple dots
  if ((value.match(/\./g) || []).length > 1) {
    amountError.value = 'Invalid decimal format'
    return false
  }

  // Limit to 19 digits (excluding dot)
  const digitsOnly = value.replace('.', '')
  if (digitsOnly.length > 19) {
    amountError.value = 'Amount cannot exceed 19 digits'
    return false
  }

  // Prevent "." or empty
  if (!value || value === '.') {
    amountError.value = 'Amount must be greater than 0'
    return false
  }

  const amount = Number(value)

  if (isNaN(amount) || amount <= 0) {
    amountError.value = 'Amount must be greater than 0'
    return false
  }

  if (!token.value) {
    amountError.value = 'Invalid token selected'
    return false
  }

  if (token.value.minInvoice && amount < token.value.minInvoice) {
    amountError.value = `Min. amount is ${token.value.minInvoice} ${token.value.symbol}`
    return false
  }

  amountError.value = ''
  return true
}

const validateDescription = () => {
  if (description.value.length > 1000) {
    descriptionError.value = 'Description is too long'
    return false
  }
  descriptionError.value = ''
  return true
}

const confirmInvoice = async () => {
  amountError.value = ''
  descriptionError.value = ''

  const isAmountValid = validateInvoiceAmount()
  const isDescriptionValid = validateDescription()

  if (!token.value) {
    amountError.value = 'Invalid token selected'
    return
  }


  if (!isAmountValid || !isDescriptionValid) return

  try {
    const query: Record<string, string> = {
        token: token.value.symbol,
        amount: invoiceAmount.value,
    }

    if (description.value.trim() !== '') {
      query.description = description.value
    }

    router.push({
      path: '/invoice/confirm',
      query,
    })
  } catch (error) {
    console.error('[InvoiceCreate] Failed to create invoice:', error)
    amountError.value = createError.value || 'Failed to create invoice'
  }
}

// ---------- LIFECYCLE ----------
onMounted(() => {
  invoiceStore.createError = null
})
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

textarea::-webkit-scrollbar {
  width: 4px;
}

textarea::-webkit-scrollbar-track {
  background: transparent;
}

textarea::-webkit-scrollbar-thumb {
  background: #2c2c2c;
  border-radius: 2px;
}

textarea::-webkit-scrollbar-thumb:hover {
  background: #3c3c3c;
}
</style>