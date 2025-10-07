<template>
  <div class="flex flex-col mt-4 items-center justify-start w-full h-screen overflow-y-hidden overflow-x-hidden">

    <section class="flex flex-col items-center w-full mb-8">
      <h2 class="text-base font-semibold flex self-start uppercase text-[#9b9b9b]">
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

    <section class="flex flex-col items-center w-full space-y-4">
      <!-- Language Dropdown -->
      <div class="w-full relative rounded-none" ref="dropdownContainer">
        <UButton
          @click="toggleDropdown"
          class="text-sm w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent"
        >
          <p>{{ $t('language') }}</p>
          
          <div class="flex items-center space-x-3 text-[#9b9b9b] justify-center flex-row">
            <p class="text-end">{{ selectedLanguageName }}</p>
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

      <UButton
        class="text-sm rounded-none flex w-full justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent"
      >
        <p>{{ $t('enableSounds') }}</p>
        <USwitch v-model="soundsEnabled" color="neutral" @update:model-value="toggleSounds" />
      </UButton>

      <span class="border-[0.1rem] border-[#2d2d2d] w-full"></span>
    </section>
  </div>
</template>

<script>
export default {
  data() {
    return {
      loading: false,
      error: null,
      dropdownOpen: false,
      selectedLanguage: '',
      soundsEnabled: false,
      languages: [
        { code: 'en', name: 'English' },
        { code: 'es', name: 'Español' },
        { code: 'pt', name: 'Português' },
        { code: 'ru', name: 'Русский' },
        { code: 'zh', name: '中文' },
        { code: 'ar', name: 'العربية' },
      ],
    }
  },
  computed: {
    selectedLanguageName() {
      const lang = this.languages.find((l) => l.code === this.selectedLanguage)
      return lang ? lang.name : ''
    },
  },
  methods: {
    toggleDropdown() {
      this.dropdownOpen = !this.dropdownOpen
    },
    selectLanguage(lang) {
      if (this.selectedLanguage === lang.code) {
        this.dropdownOpen = false
        return
      }

      this.selectedLanguage = lang.code
      
      // Check if i18n is available
      if (this.$i18n) {
        this.$i18n.locale = lang.code
      }
      
      // Save to localStorage with error handling
      try {
        localStorage.setItem('lang', lang.code)
      } catch (e) {
        console.error('Failed to save language preference:', e)
      }
      
      this.dropdownOpen = false
    },
    toggleSounds(value) {
      try {
        localStorage.setItem('soundsEnabled', value.toString())
      } catch (e) {
        console.error('Failed to save sound preference:', e)
      }
    },
    handleClickOutside(e) {
      if (this.$refs.dropdownContainer && !this.$refs.dropdownContainer.contains(e.target)) {
        this.dropdownOpen = false
      }
    },
    initializeSettings() {
      try {
        // Initialize language
        const savedLang = localStorage.getItem('lang')
        const defaultLang = this.$i18n?.locale || 'en'
        this.selectedLanguage = savedLang || defaultLang
        
        // Set the locale if i18n is available
        if (this.$i18n && savedLang) {
          this.$i18n.locale = savedLang
        }

        // Initialize sounds preference
        const savedSounds = localStorage.getItem('soundsEnabled')
        this.soundsEnabled = savedSounds === 'true'
      } catch (e) {
        console.error('Failed to initialize settings:', e)
        this.selectedLanguage = 'en'
        this.soundsEnabled = false
      }
    },
  },
  mounted() {
    this.initializeSettings()
    
    // Add click outside listener
    document.addEventListener('click', this.handleClickOutside)
  },
  beforeUnmount() {
    // Clean up event listener
    document.removeEventListener('click', this.handleClickOutside)
  },
}
</script>

<style scoped>
html, body {
  overflow: hidden;
  height: 100%;
}
</style>