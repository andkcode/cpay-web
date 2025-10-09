<template>
  <div class="flex flex-col mx-auto mt-4 items-center justify-center w-full">
    <section class="flex flex-col items-center w-full mb-8">
      <h2
        class="text-base font-semibold flex uppercase self-start text-[#9b9b9b]"
      >
        {{ $t('compliancePolicy') }}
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

    <section class="flex flex-col items-center w-full"></section>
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
