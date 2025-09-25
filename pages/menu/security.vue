<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">

    <section class="flex flex-col items-center w-full mb-8">
      <h2 class="text-base font-semibold flex self-start text-[#9b9b9b]">SECURITY</h2>
    </section>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-col items-center justify-center w-full">
      <Spinner />
      <span class="text-gray-400">Loading coins...</span>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="text-red-500 text-center py-4">{{ error }}</div>

    <section class="flex flex-col items-center w-full space-y-4 overflow-hidden">
      
    <UButton class="text-sm rounded-none w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent">
        <p>Backup Email</p>
        
      </UButton>
    <span class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"></span> 
     <UButton class="text-sm rounded-none w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent">
        <p>Edit Passcode</p>
      </UButton>
    <span class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"></span> 
     <UButton class="text-sm rounded-none w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-red-500 bg-transparent hover:bg-transparent active:bg-transparent">
        <p>Remove Passcode</p>
      </UButton>
     <UButton class="text-sm rounded-none w-full mt-6 flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-red-500 bg-transparent hover:bg-transparent active:bg-transparent">
        <p>Terminate all sessions</p>
      </UButton>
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
