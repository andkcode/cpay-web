// composables/useTelegramAvatar.ts
import { ref } from 'vue'

export function useTelegramAvatar() {
  const avatarUrl = ref<string | null>(null)

  const getNetlifyImageUrl = (originalUrl: string, width = 24, height = 24) => {
    if (!originalUrl) return '/default-avatar.png'
    return `/.netlify/images?w=${width}&h=${height}&url=${encodeURIComponent(originalUrl)}`
  }

  const setAvatar = (originalUrl: string | null, width = 24, height = 24) => {
    avatarUrl.value = originalUrl
      ? getNetlifyImageUrl(originalUrl, width, height)
      : '/default-avatar.png'
  }

  const initFromWebApp = () => {
    const tg = window.Telegram?.WebApp
    if (tg?.initDataUnsafe?.user?.photo_url) {
      // передаём ОРИГИНАЛЬНЫЙ Telegram URL, без вложенного /.netlify/images
      setAvatar(tg.initDataUnsafe.user.photo_url, 48, 48)
    } else {
      setAvatar(null)
    }
  }

  return {
    avatarUrl,
    setAvatar,
    getNetlifyImageUrl,
    initFromWebApp
  }
}
