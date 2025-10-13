<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
<script lang="ts">
import { useAuthApi } from '@/composables/useAuthApi'
import { defineNuxtPlugin } from '#app';

export default defineNuxtPlugin(async () => {
  const authApi = useAuthApi()

  try {
    const ok = await authApi.initWebApp()
    if (!ok) {
      console.warn('[initAuth] Telegram WebApp not detected')
      return
    }

    const user = await authApi.detectTelegramUser()
    if (!user) {
      console.warn('[initAuth] No Telegram user found in initDataUnsafe')
      return
    }

    // Token refresh (preemptive if near expiry)
    await authApi.refreshTokenIfNeeded()
  } catch (err) {
    console.error('[initAuth] initialization failed:', err)
  }
})
</script>
