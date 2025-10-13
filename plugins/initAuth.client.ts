import { useAuthApi } from '@/composables/useAuthApi'
import { useAuthStore } from '@/stores/useAuthStore'

export default defineNuxtPlugin(async () => {
  const authApi = useAuthApi()
  const auth = useAuthStore()

  try {
    // Hydrate stored token/user before doing anything else
    auth.hydrateFromStorage?.()

    // Initialize Telegram WebApp
    const ok = await authApi.initWebApp()
    if (!ok) {
      console.warn('[initAuth.plugin] Telegram WebApp not detected.')
      return
    }

    // Detect Telegram user (sets user in store)
    const user = await authApi.detectTelegramUser()

    // Refresh token if needed (auto reissue if expired or missing)
    if (user) {
      await authApi.refreshTokenIfNeeded()
    }
  } catch (err) {
    console.error('[initAuth.plugin] Failed to initialize Telegram auth:', err)
    auth.clearAuth()
  }
})
