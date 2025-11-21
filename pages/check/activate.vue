<template>
  <div class="flex flex-col items-center justify-center mt-4 w-full">
    <!-- Loading State -->
    <div v-if="isActivating" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-[#9b9b9b]">{{ $t('loading') }}</span>
    </div>

      <section class="flex flex-col items-center w-full mb-2">
        <h2
          class="text-base font-semibold uppercase flex self-start text-[#9b9b9b]"
        >
          {{ $t('activateCheck') }}
        </h2>
      </section>

    <!-- Main Content -->
    <section class="w-full rounded-lg flex flex-col">
      <div class="space-y-6 mt-4">
        <!-- Public ID input -->
        <div class="w-full space-y-6">
          <div class="space-y-2">
            <div
              class="relative w-full items-center justify-center rounded-[0.8rem] border-2 transition-all duration-200"
              :class="inputBorderClass"
            >
              <input
                v-model.trim="publicId"
                type="text"
                placeholder=" "
                id="public-id"
                class="peer w-full py-2.5 px-4 outline-none bg-transparent"
                @input="handleInput"
                @keyup.enter="handleActivate"
                :disabled="isActivating"
              />
              <label
                for="public-id"
                class="absolute left-4 top-2.5 text-sm transition-all peer-placeholder-shown:top-2.5 peer-focus:left-3 peer-placeholder-shown:text-base peer-placeholder-shown:text-[#9b9b9b] peer-focus:top-[-0.55rem] peer-focus:px-1 peer-focus:bg-[#1d1d1d] peer-focus:font-semibold peer-focus:text-xs peer-[&:not(:placeholder-shown)]:top-[-0.55rem] peer-[&:not(:placeholder-shown)]:bg-[#1d1d1d] peer-[&:not(:placeholder-shown)]:left-3 peer-[&:not(:placeholder-shown)]:text-xs peer-[&:not(:placeholder-shown)]:px-1 peer-[&:not(:placeholder-shown)]:text-[#9b9b9b] peer-[&:not(:placeholder-shown)]:font-semibold"
              >
                {{ $t('checkId') }}
              </label>
            </div>
            
            <!-- Validation Error -->
            <p v-if="validationError" class="text-red-500 text-sm px-4">
              {{ validationError }}
            </p>
          </div>
        </div>
      </div>

      <!-- Activation Error -->
      <p v-if="activationError" class="text-red-500 text-sm px-4 py-2">
        {{ activationError.includes('409') ? $t('checkAlreadyActivatedOrCancelled') : $t('checkIdIsInvalid')}}
      </p>
    </section>

    <!-- Continue Button -->
    <button
      @click="handleActivate"
      class="bottom-2 w-[calc(100%-2rem)] cursor-pointer fixed rounded-sm justify-center items-center bg-blue-600 hover:bg-blue-800 active:bg-blue-800 text-white font-semibold py-2 px-0 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
      :disabled="!isFormValid || isActivating"
    >
      {{ isActivating ? $t('loading') : $t('activate') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useCheckStore } from '@/stores/useCheckStore'
import Spinner from '@/components/Spinner.vue'

const route = useRoute()
const router = useRouter()
const checkStore = useCheckStore()

const { activatingMap, activateError: activateErrorMap } = storeToRefs(checkStore)

// ─── State ──────────────────────────────────────────────
const publicId = ref('')
const validationError = ref('')

// ─── Computed ───────────────────────────────────────────
const isActivating = computed(() => activatingMap.value.has(publicId.value))

const activationError = computed(() => {
  if (!publicId.value) return ''
  return activateErrorMap.value.get(publicId.value) || ''
})

console.log(activationError.value)

const inputBorderClass = computed(() => {
  if (validationError.value || activationError.value) {
    return 'border-red-500'
  }
  return 'border-[#2c2c2c] focus-within:border-blue-600'
})

const isFormValid = computed(() => {
  return publicId.value.length > 0 && !validationError.value
})

// ─── Methods ────────────────────────────────────────────

const handleInput = () => {
  // Clear errors on input change
  validationError.value = ''
  
  // Clear activation error for this publicId
  if (publicId.value && activateErrorMap.value.has(publicId.value)) {
    activateErrorMap.value.delete(publicId.value)
  }
}

const ACTIVATION_ID_REGEX = /^[A-Za-z0-9]{18}$/

const validatePublicId = (): boolean => {
  const trimmed = publicId.value.trim()

  if (!trimmed) {
    validationError.value = 'Public ID is required'
    return false
  }

  if (trimmed.length !== 18) {
    validationError.value = 'Public ID must be exactly 18 characters long'
    return false
  }

  if (!ACTIVATION_ID_REGEX.test(trimmed)) {
    validationError.value =
      'Public ID contains invalid characters (only A–Z, a–z, 0–9 allowed)'
    return false
  }

  validationError.value = ''
  return true
}

const handleActivate = async () => {
  if (!validatePublicId() || isActivating.value) {
    return
  }

  try {
    const activateCheck = await checkStore.activateCheck(publicId.value)

    if (activateCheck && activateCheck.publicId) {
      router.push({
        path: '/check/success',
        query: {
          checkData: JSON.stringify({
            publicId: activateCheck.publicId,
            token: activateCheck.token,
            amount: activateCheck.amount,
            creatorTelegramUsername: activateCheck.creatorTelegramUsername,
            note: activateCheck.note,
            type: 'activate',
          }),
        },
      })
    } else {
      console.error('Invalid check response:', activateCheck)
    }

  } catch (err) {
    // Add logging to see the error
    console.error('Error activating check:', err)
    
    // The error is now in the store's activateError Map
    // Force check what's in the map
    console.log('Error for this publicId:', activateErrorMap.value.get(publicId.value))
  }
}

// ─── Lifecycle ──────────────────────────────────────────
onMounted(() => {
  const queryId = route.query.publicId
  if (typeof queryId === 'string' && queryId.trim()) {
    publicId.value = queryId.trim()
  }
})
</script>

<style scoped>
/* Remove number input spinners */
input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

input[type='number'] {
  -moz-appearance: textfield;
}
</style>