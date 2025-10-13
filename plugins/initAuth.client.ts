// /plugins/initAuth.client.ts
import { useAuthApi } from '@/composables/useAuthApi'

export default defineNuxtPlugin(async () => {
  const authApi = useAuthApi()
  try {
    const ok = await authApi.initWebApp()
    if (!ok) return
    const user = await authApi.detectTelegramUser()
    if (user) await authApi.refreshTokenIfNeeded()
  } catch (err) {
    console.error('[initAuth.plugin] Failed to initialize Telegram auth:', err)
  }
})
