// plugins/initAuth.client.ts
import { useAuthApi } from '@/composables/useAuthApi'
import { useAuthStore } from '@/stores/useAuthStore'

export default defineNuxtPlugin(async () => {
  const authApi = useAuthApi()
  const authStore = useAuthStore()

  try {
    // Initialize Telegram WebApp (if you have Telegram auth)
    const ok = await authApi.initWebApp?.()
    if (!ok) return

    // Detect Telegram user
    const user = await authApi.detectTelegramUser?.()
    if (user) {
      authStore.setUser(user)
      await authApi.refreshTokenIfNeeded?.()
    }
  } catch (err) {
    console.error('[initAuth.plugin] Failed to initialize Telegram auth:', err)
  }
})
