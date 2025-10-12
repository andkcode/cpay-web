<!-- app.vue -->
<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>

<script lang="ts">
import { onMounted } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'
import { useAuthStore } from '@/stores/useAuthStore'

export default {
  setup() {
    const authApi = useAuthApi()
    const authStore = useAuthStore()

    onMounted(async () => {
      // Восстанавливаем токен из sessionStorage
      authStore.hydrateFromSession()

      // Инициализация Telegram WebApp
      const webOk = await authApi.initWebApp()
      if (!webOk) {
        console.warn('[app.vue] Telegram WebApp not detected')
        return
      }

      // Если токен отсутствует или просрочен, выдаем новый JWT
      if (!authStore.isAuthenticated) {
        try {
          await authApi.issueSecureJwt()
          console.log('[app.vue] JWT issued successfully')
        } catch (err) {
          console.error('[app.vue] JWT issuance failed:', err)
        }
      }
    })
  },
}
</script>
