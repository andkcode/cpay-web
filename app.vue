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
    // 1️⃣ Initialize Telegram WebApp
    const ok = await authApi.initWebApp()
    if (!ok) {
      console.warn('[initAuth] Telegram WebApp not detected')
      return
    }

    // 2️⃣ Detect Telegram user from initDataUnsafe
    const user = await authApi.detectTelegramUser()
    if (!user) {
      console.warn('[initAuth] No Telegram user found in initDataUnsafe')
      return
    }

    // 3️⃣ Refresh JWT if needed
    await authApi.refreshTokenIfNeeded()
  } catch (err) {
    console.error('[initAuth] initialization failed:', err)
  }
})
</script>
