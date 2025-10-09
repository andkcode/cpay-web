<template>
  <div class="flex flex-col mt-4 items-center justify-start w-full h-screen overflow-hidden">
    <section class="flex flex-col items-center w-full mb-8">
      <h2 class="text-base font-semibold self-start uppercase text-[#9b9b9b]">
        {{ $t('settings') }}
      </h2>
    </section>

    <div v-if="loading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-gray-400">{{ t('loading') }}</span>
    </div>

    <div v-else-if="error" class="text-red-500 text-center py-4">{{ error }}</div>

    <section v-else class="flex flex-col items-center w-full space-y-4">
      <div class="w-full relative rounded-none" ref="dropdownContainer">
        <UButton @click="toggleDropdown" class="text-sm w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent">
          <p>{{ $t('language') }}</p>

          <div class="flex items-center space-x-3 text-[#9b9b9b]">
            <p>{{ selectedLanguageName }}</p>
            <UIcon
              name="mingcute:down-line"
              class="text-sm transition-transform duration-200"
              :class="{ 'rotate-180': dropdownOpen }"
            />
          </div>
        </UButton>

        <Transition
          enter-active-class="transition ease-out duration-200"
          enter-from-class="opacity-0 translate-y-1"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition ease-in duration-150"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 translate-y-1"
        >
          <ul
            v-show="dropdownOpen"
            class="absolute right-0 top-8 w-[10rem] max-h-[16rem] overflow-y-auto border-2 border-[#353535] bg-[#2c2c2c] shadow-lg rounded-lg z-10"
          >
            <select v-model="language"> 
              <option 
                v-for="item in locales"
                :key="typeof item === 'object' ? item.code : item"
                :value="typeof item === 'object' ? item.code : item"
              >
              {{ typeof item === 'object' ? item.name : item  }}
            </option>
            </select>
          </ul>
        </Transition>
      </div>

      <span class="border-[0.1rem] border-[#2d2d2d] w-full"></span>

      <UButton
        class="text-sm rounded-none flex w-full justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent"
      >
        <p>{{ t('enableSounds') }}</p>
        <USwitch v-model="soundsEnabled" color="neutral" @update:model-value="toggleSounds" />
      </UButton>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '#imports'

const { locales, locale, setLocale, t } = useI18n()

const loading = ref(false)
const error = ref(null)
const dropdownOpen = ref(false)
const dropdownContainer = ref(null)
const soundsEnabled = ref(false)

const language = computed({
  get: () => locale.value,
  set: (value) => {
    setLocale(value)
  },
})

function toggleDropdown() {
  dropdownOpen.value = !dropdownOpen.value
}

</script>
