<template>
  <div class="flex flex-col mt-4 items-center justify-start w-full h-screen overflow-hidden">
    <section class="flex flex-col items-center w-full mb-8">
      <h2 class="text-base font-semibold self-start uppercase text-[#9b9b9b]">
        {{ t('settings') }}
      </h2>
    </section>

    <section class="flex flex-col items-center w-full space-y-4">
      <!-- Language Dropdown -->
      <div class="w-full relative" ref="dropdownContainer">
        <UButton @click="toggleDropdown"
          class="text-sm w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent">
          <p>{{ t('language') }}</p>
          <div class="flex items-center space-x-3 text-[#9b9b9b]">
            <p>{{ selectedLanguageName }}</p>
            <UIcon name="mingcute:down-line"
              class="text-sm transition-transform duration-200"
              :class="{ 'rotate-180': dropdownOpen }"/>
          </div>
        </UButton>

        <Transition
          enter-active-class="transition ease-out duration-200"
          enter-from-class="opacity-0 translate-y-1"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition ease-in duration-150"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 translate-y-1">
          <ul v-show="dropdownOpen"
            class="absolute right-0 top-8 w-[10rem] max-h-[16rem] overflow-y-auto border-2 border-[#353535] bg-[#2c2c2c] shadow-lg rounded-lg z-10">
            <li v-for="lang in languages" :key="lang.code" @click="selectLanguage(lang)"
              :class="[
                'px-4 py-2 text-sm font-semibold cursor-pointer border-b border-[#353535] hover:bg-[#353535] last:border-none',
                selectedLanguage === lang.code ? 'text-blue-500 bg-[#353535]' : 'text-white',
              ]">
              {{ lang.name }}
            </li>
          </ul>
        </Transition>
      </div>

      <span class="border-[0.1rem] border-[#2d2d2d] w-full"></span>

      <!-- Sounds Toggle -->
      <UButton class="text-sm rounded-none flex w-full justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent">
        <p>{{ t('enableSounds') }}</p>
        <USwitch v-model="soundsEnabled" color="neutral" @update:model-value="toggleSounds"/>
      </UButton>

      <span class="border-[0.1rem] border-[#2d2d2d] w-full"></span>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'

const { t, locale } = useI18n()

const loading = ref(false)
const dropdownOpen = ref(false)
const selectedLanguage = ref('')
const soundsEnabled = ref(false)
const dropdownContainer = ref(null)

const languages = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'pt', name: 'Português' },
  { code: 'ru', name: 'Русский' },
  { code: 'zh', name: '中文' },
  { code: 'ar', name: 'العربية' },
]

const selectedLanguageName = computed(() => {
  const lang = languages.find((l) => l.code === selectedLanguage.value)
  return lang ? lang.name : ''
})

const toggleDropdown = () => { dropdownOpen.value = !dropdownOpen.value }

const selectLanguage = async (lang) => {
  if (selectedLanguage.value === lang.code) {
    dropdownOpen.value = false
    return
  }
  selectedLanguage.value = lang.code
  await locale.setLocale(lang.code) // lazy-load JSON dynamically
  localStorage.setItem('lang', lang.code)
  dropdownOpen.value = false
}

const toggleSounds = (value) => {
  try { localStorage.setItem('soundsEnabled', value.toString()) } 
  catch (e) { console.error(e) }
}

const handleClickOutside = (e) => {
  if (dropdownContainer.value && !dropdownContainer.value.contains(e.target)) {
    dropdownOpen.value = false
  }
}

const initializeSettings = async () => {
  const storedLang = localStorage.getItem('lang') || locale.value || 'en'
  selectedLanguage.value = storedLang
  await locale.setLocale(storedLang) // lazy-load JSON on first load

  soundsEnabled.value = localStorage.getItem('soundsEnabled') === 'true'
}

onMounted(() => {
  initializeSettings()
  document.addEventListener('click', handleClickOutside)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>
