<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
<script setup lang="ts">
import { useAuthApi } from '@/composables/useAuthApi'

const authApi = useAuthApi()

if (process.client) {
  authApi.initWebApp().then(() => {
    authApi.detectTelegramUser().then((user) => {
      if (user) authApi.refreshTokenIfNeeded()
    })
  })
}
</script>
