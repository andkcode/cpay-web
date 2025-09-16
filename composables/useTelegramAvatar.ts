// composables/useTelegramAvatar.ts
import { ref } from 'vue'

export function useTelegramAvatar() {
  // ref для хранения текущего URL аватара
  const avatarUrl = ref<string | null>(null)

  /**
   * Генерирует корректный URL через Netlify Image Transform
   * @param originalUrl - оригинальный URL изображения (Telegram avatar)
   * @param width - ширина изображения
   * @param height - высота изображения
   */
  const getNetlifyImageUrl = (originalUrl: string, width = 24, height = 24) => {
    if (!originalUrl) return null
    return `/.netlify/images?w=${width}&h=${height}&url=${encodeURIComponent(originalUrl)}`
  }

  /**
   * Устанавливает аватар по оригинальному URL Telegram
   * Если URL пустой, можно использовать дефолтный аватар
   */
  const setAvatar = (originalUrl: string | null, width = 24, height = 24) => {
    if (!originalUrl) {
      avatarUrl.value = '/default-avatar.png' // путь к дефолтному аватару
      return
    }
    avatarUrl.value = getNetlifyImageUrl(originalUrl, width, height)
  }

  /**
   * Инициализация из Telegram WebApp
   */
  const initFromWebApp = () => {
    const tg = window.Telegram?.WebApp
    if (tg?.initDataUnsafe?.user?.photo_url) {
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
