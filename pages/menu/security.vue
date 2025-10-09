<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <section class="flex flex-col items-center w-full mb-8">
      <h2
        class="text-base font-semibold uppercase flex self-start text-[#9b9b9b]"
      >
        {{ $t('security') }}
      </h2>
    </section>

    <!-- Loading State -->
    <div
      v-if="loading"
      class="flex flex-col items-center justify-center w-full"
    >
      <Spinner />
      <span class="text-gray-400">{{ $t('loading') }}</span>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="text-red-500 text-center py-4">
      {{ $t(error) }}
    </div>

    <section
      class="flex flex-col items-center w-full space-y-4 overflow-hidden"
    >
      <UButton
        class="text-sm rounded-none w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent"
      >
        <p>Backup Email</p>
      </UButton>
      <span
        class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"
      ></span>
      <UButton
        class="text-sm rounded-none w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-white bg-transparent hover:bg-transparent active:bg-transparent"
      >
        <p>Edit Passcode</p>
      </UButton>
      <span
        class="border-[0.1rem] border-[#2d2d2d] w-full flex flex-row"
      ></span>
      <UButton
        class="text-sm rounded-none w-full flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-red-500 bg-transparent hover:bg-transparent active:bg-transparent"
      >
        <p>Remove Passcode</p>
      </UButton>
      <UButton
        class="text-sm rounded-none w-full mt-6 flex justify-between items-center font-semibold cursor-pointer px-0 py-0 text-red-500 bg-transparent hover:bg-transparent active:bg-transparent"
      >
        <p>Terminate all sessions</p>
      </UButton>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const route = useRoute()
const router = useRouter()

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
