<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
<script setup lang="ts">
import { useTelegramLang } from '@/composables/useTelegramLang'
import { onMounted } from 'vue'
const { initLanguage } = useTelegramLang()

onMounted(async () => {
  await initLanguage()
})
</script>
