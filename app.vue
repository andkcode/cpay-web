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

const authApi = useAuthApi()

onMounted(async () => {
  try {
    const ok = await authApi.initWebApp()
    if (!ok) {
      new Error('[initAuth] Telegram WebApp not detected')
      return
    }

    const user = await authApi.detectTelegramUser()
    if (!user) {
      new Error('[initAuth] No Telegram user found in initDataUnsafe')
      return
    }

    // Preemptively refresh token if expired or near expiry
    await authApi.refreshTokenIfNeeded()
  } catch (err) {
    console.error('[initAuth] initialization failed:', err)
  }
})
</script>
