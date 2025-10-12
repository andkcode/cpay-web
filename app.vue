<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'
// app.vue or plugin
const { initWebApp, issueSecureJwt } = useAuthApi()

onMounted(async () => {
  const ok = await initWebApp()
  if (ok) await issueSecureJwt()
})
</script>