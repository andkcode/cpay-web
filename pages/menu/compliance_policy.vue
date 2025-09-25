<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">

    <section class="flex flex-col items-center w-full mb-8">
      <h2 class="text-base font-semibold flex self-start text-[#9b9b9b]">COMPLIANCE POLICY</h2>
    </section>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-gray-400">Loading coins...</span>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="text-red-500 text-center py-4">{{ error }}</div>

    <section class="flex flex-col items-center w-full">
      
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
    };
  },
  computed: {
    selectedLanguageName() {
      const lang = this.languages.find(l => l.code === this.selectedLanguage);
      return lang ? lang.name : 'Select Language';
    },
  },
  methods: {
    toggleDropdown() {
      this.dropdownOpen = !this.dropdownOpen;
    },
    selectLanguage(lang) {
      this.selectedLanguage = lang.code;
      this.dropdownOpen = false;
      console.log("Selected:", lang.code);
    },
  },
  mounted() {
    // Close dropdown if clicked outside
    document.addEventListener('click', (e) => {
      const dropdown = this.$el.querySelector('.relative');
      if (!dropdown.contains(e.target)) {
        this.dropdownOpen = false;
      }
    });
  },
};
</script>
