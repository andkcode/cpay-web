<template>
  <div
    class="flex flex-col mt-4 items-center justify-start w-full h-screen overflow-hidden"
  >
    <section class="flex flex-col items-center w-full mb-8">
      <h2 class="text-base font-semibold self-start uppercase text-[#9b9b9b]">
        {{ $t('settings') }}
      </h2>
    </section>

    <div
      v-if="loading"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-gray-400">{{ t('loading') }}</span>
    </div>

    <div v-else-if="error" class="text-red-500 text-center py-4">
      {{ error }}
    </div>

    <section v-else class="flex flex-col items-center w-full space-y-4">
      <!-- Language Selector -->
      <UButton
        @click="toggleDropdown"
        class="text-sm w-full flex justify-between hover:bg-transparent active:bg-transparent items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent"
      >
        <p>{{ $t('language') }}</p>
        <div class="flex items-center space-x-5 text-[#9b9b9b]">
          <Transition
            enter-active-class="transition ease-out duration-200"
            enter-from-class="opacity-0 translate-y-1"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition ease-in duration-150"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 translate-y-1"
          >
            <select
              v-model="language"
              class="flex cursor-pointer w-[6rem] text-center focus:outline-none border-none overflow-y-auto border shadow-lg"
            >
              <option
                v-for="item in locales"
                :key="typeof item === 'object' ? item.code : item"
                :value="typeof item === 'object' ? item.code : item"
                class="bg-[#1f1f1f] text-[#d1d1d1] hover:bg-[#333] cursor-pointer px-5 py-5 top-10 rounded-md"
              >
                {{ typeof item === 'object' ? item.name : item }}
              </option>
            </select>
          </Transition>
        </div>
      </UButton>

      <span class="border-[0.1rem] border-[#2d2d2d] w-full"></span>

      <!-- Sound Switch -->
      <UButton
        class="text-sm hover:bg-transparent cursor-pointer active:bg-transparent rounded-none flex w-full justify-between items-center font-semibold px-0 py-0 text-white bg-transparent"
      >
        <p>{{ t('enableSounds') }}</p>
        <USwitch
          v-model="soundsEnabled"
          color="neutral"
          @update:model-value="toggleSounds"
        />
      </UButton>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '#imports'
import { useRouter, useRoute } from 'vue-router'

const route = useRoute()
const router = useRouter()

const { locales, locale, setLocale, t } = useI18n()

const loading = ref(false)
const error = ref(null)
const dropdownOpen = ref(false)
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

/* 🔊 Toggle all app sounds */
function toggleSounds(enabled) {
  soundsEnabled.value = enabled

  // Save preference for persistence
  try {
    localStorage.setItem('soundsEnabled', enabled)
  } catch (e) {
    console.warn('LocalStorage unavailable in this environment')
  }

  // Stop currently playing audio
  if (!enabled) {
    document.querySelectorAll('audio').forEach((audio) => {
      audio.pause()
      audio.currentTime = 0
    })
  }
}

/* Restore preference on load */
onMounted(() => {
  try {
    const saved = localStorage.getItem('soundsEnabled')
    soundsEnabled.value = saved == null ? true : saved === 'true'
  } catch (e) {
    console.warn('LocalStorage unavailable in this environment')
    soundsEnabled.value = true
  }
})

declare global {
  interface Window {
    Telegram: any
  }
}

onMounted(() => {
  if (window.Telegram?.WebApp) {
    const WebApp = window.Telegram.WebApp
    WebApp.ready()
    WebApp.expand()
    WebApp.BackButton.show()
    WebApp.BackButton.onClick(() => {
      router.push(`/menu`)
    })
  }
})
</script>

<style>
html,
body {
  overflow: hidden; /* Prevent scrolling */
  height: 100%; /* Ensure full height */
  scrollbar-width: none; /* Hide scrollbar in Firefox */
  -ms-overflow-style: none; /* Hide scrollbar in IE/Edge */
}

html::-webkit-scrollbar,
body::-webkit-scrollbar {
  display: none; /* Hide scrollbar in Chrome/Safari */
}
</style>
