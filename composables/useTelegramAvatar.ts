// composables/useTelegramAvatar.ts
import { ref } from 'vue'

/**
 * Возвращает URL изображения через Netlify Image Transform
 * @param originalUrl - оригинальный URL изображения (Telegram avatar)
 * @param width - ширина изображения
 * @param height - высота изображения
 */
export function useTelegramAvatar() {
  const getNetlifyImageUrl = (originalUrl: string, width = 24, height = 24) => {
    return `/.netlify/images?w=${width}&h=${height}&url=${encodeURIComponent(originalUrl)}`
  }

  // ref для хранения текущего URL аватара
  const avatarUrl = ref<string | null>(null)

  /**
   * Устанавливает аватар по оригинальному URL Telegram
   */
  const setAvatar = (originalUrl: string, width = 24, height = 24) => {
    avatarUrl.value = getNetlifyImageUrl(originalUrl, width, height)
  }

  return {
    avatarUrl,
    setAvatar,
    getNetlifyImageUrl
  }
}
