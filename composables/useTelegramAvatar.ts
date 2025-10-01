import { ref, onMounted, watch } from 'vue'
import { useRuntimeConfig } from '#app'

export interface TelegramUser {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  photo_url?: string
}

export function useTelegramAvatar() {
  const user = ref<TelegramUser | null>(null)
  const avatarUrl = ref<string>('')
  const size = ref(128)

  const runtimeConfig = useRuntimeConfig()

  const buildAvatarUrl = () => {
    if (!user.value?.id) return '/default-avatar.png'
    const base = runtimeConfig.public.apiBase.replace('/api/v1', '')
    return `${base}/avatars/${user.value.id}.png?sizePx=${size.value}`
  }

  const initFromWebApp = () => {
    const tg = (window as any).Telegram?.WebApp
    if (tg?.initDataUnsafe?.user) {
      user.value = tg.initDataUnsafe.user
      avatarUrl.value = buildAvatarUrl()
    }
  }

  watch([user, size], () => {
    avatarUrl.value = buildAvatarUrl()
  })

  onMounted(() => {
    initFromWebApp()
  })

  return { user, avatarUrl, size, initFromWebApp }
}
