<template>
  <div class="flex flex-col mt-4 items-center justify-start w-full h-screen overflow-hidden">
    <!-- Header -->
    <section class="flex flex-col items-center w-full mb-8">
      <h2 class="text-base font-semibold self-start uppercase text-[#9b9b9b]">
        {{ $t('settings') }}
      </h2>
    </section>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="text-red-500 text-center py-4">
      {{ error }}
    </div>

    <!-- Settings Section -->
    <section v-else class="flex flex-col items-center w-full space-y-4">
      <!-- Language Dropdown -->
      <div class="w-full relative" ref="dropdownContainer">
        <UButton
          @click="toggleDropdown"
          class="text-sm w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent"
        >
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
            <li
              v-for="lang in languages"
              :key="lang.code"
              @click="selectLanguage(lang)"
              :class="[
                'px-4 py-2 text-sm font-semibold cursor-pointer border-b border-[#353535] hover:bg-[#353535] active:bg-[#3a3a3a] transition-colors duration-150 last:border-none',
                selectedLanguage === lang.code ? 'text-blue-500 bg-[#353535]' : 'text-white',
              ]"
            >
              {{ lang.name }}
            </li>
          </ul>
        </Transition>
      </div>

      <span class="border-[0.1rem] border-[#2d2d2d] w-full"></span>

      <!-- Sounds Toggle -->
      <UButton
        class="text-sm flex w-full justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent"
      >
        <p>{{ $t('enableSounds') }}</p>
        <USwitch v-model="soundsEnabled" color="neutral" @update:model-value="toggleSounds" />
      </UButton>

      <span class="border-[0.1rem] border-[#2d2d2d] w-full"></span>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useI18n } from 'vue-i18n'

// i18n setup
const { t, locale } = useI18n({ useScope: 'global' })

// State
const loading = ref(false)
const error = ref(null)
const dropdownOpen = ref(false)
const dropdownContainer = ref(null)
const soundsEnabled = ref(false)

// Available languages
const languages = ref([
  { code: 'en', name: 'English' },
  { code: 'ru', name: 'Русский' },
  { code: 'es', name: 'Español' },
  { code: 'pt', name: 'Português' },
  { code: 'ar', name: 'العربية' },
  { code: 'zh', name: '中文' },
])

// Selected language
const selectedLanguage = ref(locale.value || 'en')

// Computed name
const selectedLanguageName = computed(() => {
  const lang = languages.value.find((l) => l.code === selectedLanguage.value)
  return lang ? lang.name : 'English'
})

// Dropdown toggle
const toggleDropdown = () => {
  dropdownOpen.value = !dropdownOpen.value
}

// Select language
const selectLanguage = (lang) => {
  selectedLanguage.value = lang.code
  locale.value = lang.code
  dropdownOpen.value = false
  localStorage.setItem('userLanguage', lang.code)
}

// Toggle sounds
const toggleSounds = (value) => {
  soundsEnabled.value = value
  localStorage.setItem('soundsEnabled', value.toString())
}

// Click outside to close dropdown
const handleClickOutside = (event) => {
  if (dropdownContainer.value && !dropdownContainer.value.contains(event.target)) {
    dropdownOpen.value = false
  }
}

// Load settings from localStorage
const loadSettings = () => {
  loading.value = true
  try {
    const savedLanguage = localStorage.getItem('userLanguage')
    if (savedLanguage) {
      selectedLanguage.value = savedLanguage
      locale.value = savedLanguage
    }
    const savedSounds = localStorage.getItem('soundsEnabled')
    if (savedSounds !== null) {
      soundsEnabled.value = savedSounds === 'true'
    }
  } catch (err) {
    error.value = t('error')
    console.error('Error loading settings:', err)
  } finally {
    loading.value = false
  }
}

// RTL support for Arabic
watch(locale, (newLocale) => {
  if (['ar'].includes(newLocale)) {
    document.documentElement.dir = 'rtl'
  } else {
    document.documentElement.dir = 'ltr'
  }
})

// Lifecycle
onMounted(() => {
  loadSettings()
  document.addEventListener('click', handleClickOutside)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>
