<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <section class="flex flex-col items-center w-full mb-8">
      <h2 class="text-base font-semibold flex self-start text-[#9b9b9b]">
        SETTINGS
      </h2>
    </section>

    <!-- Loading State -->
    <div
      v-if="loading"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-gray-400">Loading settings...</span>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="text-red-500 text-center py-4">
      {{ error }}
    </div>

    <section
      class="flex flex-col items-center w-full space-y-4 overflow-hidden"
    >
      <!-- <UButton class="text-sm rounded-none w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent">
        <p>Time Zone</p>
      </UButton>
    <span class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"></span> -->
      <!-- Language Dropdown -->
      <div class="relative w-full rounded-none">
        <UButton
          @click="toggleDropdown"
          class="text-sm w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent"
        >
          <p>Language</p>
          <div
            class="flex items-center space-x-3 text-[#9b9b9b] justify-center flex-row"
          >
            <p class="text-end">{{ selectedLanguageName }}</p>
            <UIcon name="mingcute:down-line" class="text-sm" />
          </div>
        </UButton>

        <ul
          v-show="dropdownOpen"
          class="absolute right-0 top-6 w-[10rem] border-2 border-[#353535] bg-[#2c2c2c] shadow-lg rounded-lg z-10"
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
      <!-- <span class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"></span>
      <UButton class="text-sm rounded-none flex w-full justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent">
        <p>Local Currency</p>
      </UButton> -->
      <span
        class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"
      ></span>
      <UButton
        class="text-sm rounded-none flex w-full justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent"
      >
        <p>Enable Sounds</p>
        <USwitch color="neutral" />
      </UButton>
      <span
        class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"
      ></span>
      <!-- <UButton class="text-sm rounded-none flex w-full justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent">
        <p>Diagnostic</p>
      </UButton>
          <span class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"></span> -->
    </section>
  </div>
</template>

<script>
export default {
  data() {
    return {
      dropdownOpen: false,
      selectedLanguage: 'en',
      languages: [
        { code: 'en', name: 'English' },
        { code: 'ru', name: 'Russian' },
      ],
    }
  },
  computed: {
    selectedLanguageName() {
      const lang = this.languages.find((l) => l.code === this.selectedLanguage)
      return lang ? lang.name : 'Select Language'
    },
  },
  methods: {
    toggleDropdown() {
      this.dropdownOpen = !this.dropdownOpen
    },
    selectLanguage(lang) {
      this.selectedLanguage = lang.code
      this.dropdownOpen = false
      console.log('Selected:', lang.code)
    },
  },
  mounted() {
    // Close dropdown if clicked outside
    document.addEventListener('click', (e) => {
      const dropdown = this.$el.querySelector('.relative')
      if (!dropdown.contains(e.target)) {
        this.dropdownOpen = false
      }
    })
  },
}
</script>
