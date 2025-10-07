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
      {{ $t(error) }}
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
            <UIcon name="mingcute:down-line" class="text-sm" />
          </div>
        </UButton>

        <ul
          v-show="dropdownOpen"
          class="absolute right-0 top-6 w-[10rem] max-h-[16rem] overflow-y-auto border-2 border-[#353535] bg-[#2c2c2c] shadow-lg rounded-lg z-10"
        >
          <li
            v-for="lang in languages"
            :key="lang.code"
            @click="selectLanguage(lang)"
            :class="[
              'px-4 py-2 font-semibold cursor-pointer border-b-2 border-[#353535] rounded-none hover:text-blue-600 active:text-blue-600 transition-colors duration-200 last:border-none',
              selectedLanguage === lang.code ? 'text-blue-600' : '',
            ]"
          >
            {{ lang.name }}
          </li>
        </ul>
      </div>

      <span class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"></span>

      <UButton
        class="text-sm rounded-none flex w-full justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent"
      >
        <p>{{ $t('enableSounds') }}</p>
        <USwitch color="neutral" />
      </UButton>

      <span class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"></span>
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
      return lang ? lang.name : this.$t('selectLanguage')
    },
  },
  methods: {
    toggleDropdown() {
      this.dropdownOpen = !this.dropdownOpen
    },
    selectLanguage(lang) {
      this.selectedLanguage = lang.code
      this.$i18n.locale = lang.code
      localStorage.setItem('lang', lang.code)
      this.dropdownOpen = false
      console.log('Language changed to:', lang.code)
    },
    handleClickOutside(e) {
      if (this.$refs.dropdownContainer && !this.$refs.dropdownContainer.contains(e.target)) {
        this.dropdownOpen = false
      }
    },
  },
  mounted() {
    // Initialize language from localStorage or i18n default
    this.selectedLanguage = localStorage.getItem('lang') || this.$i18n.locale
    
    // Set the locale if it was stored
    if (localStorage.getItem('lang')) {
      this.$i18n.locale = localStorage.getItem('lang')
    }
    
    // Add click outside listener
    document.addEventListener('click', this.handleClickOutside)
  },
  beforeUnmount() {
    // Clean up event listener
    document.removeEventListener('click', this.handleClickOutside)
  },
}
</script>

<style>
html, body {
  overflow: hidden;
  height: 100%;
}
</style>