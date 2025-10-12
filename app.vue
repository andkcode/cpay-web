<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
<!-- <script lang="ts">
// app.vue or plugin
import { useAuthApi } from '@/composables/useAuthApi'
import { defineNuxtPlugin } from '#app'
import { onMounted } from 'vue';

export default defineNuxtPlugin(() => {
  const { hydrateAuthFromSession, initWebApp } = useAuthApi()
  onMounted(async () => {
    hydrateAuthFromSession()
    await initWebApp()
  })
})
</script> -->