// composables/useTelegramAvatar.ts
import { ref } from 'vue'

export function useTelegramAvatar() {
  const avatarUrl = ref<string | null>(null)

  const getNetlifyImageUrl = (originalUrl: string, width = 24, height = 24) => {
    if (!originalUrl) return '/default-avatar.png'
    // всегда работаем с оригинальным URL Telegram
    return `/.netlify/images?w=${width}&h=${height}&url=${encodeURIComponent(originalUrl)}`
  }

  const setAvatar = (originalUrl: string | null, width = 24, height = 24) => {
    // оригинальный URL Telegram или дефолт
    avatarUrl.value = getNetlifyImageUrl(originalUrl || '', width, height)
  }

  const initFromWebApp = () => {
    const tg = window.Telegram?.WebApp
    if (tg?.initDataUnsafe?.user?.photo_url) {
      // только оригинальный URL Telegram, без повторной обёртки Netlify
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
