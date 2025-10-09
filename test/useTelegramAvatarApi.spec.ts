import { ref, nextTick } from 'vue'
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import {
  useTelegramAvatar,
  TelegramUser,
} from '@/composables/useTelegramAvatar'

// Mocks
vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: {
      apiBase: 'https://example.com/api/v1',
    },
  }),
}))

describe('useTelegramAvatar', () => {
  const mockUser: TelegramUser = {
    id: 12345,
    first_name: 'John',
    last_name: 'Doe',
    username: 'johndoe',
    photo_url: 'https://t.me/johndoe/photo.jpg',
  }

  beforeEach(() => {
    vi.resetModules()
    ;(global as any).window.Telegram = {}
  })

  afterEach(() => {
    delete (global as any).window.Telegram
  })

  it('should initialize with default values', () => {
    const { user, avatarUrl, size } = useTelegramAvatar()
    expect(user.value).toBeNull()
    expect(avatarUrl.value).toBe('')
    expect(size.value).toBe(128)
  })

  it('should build default avatar url when user is not set', () => {
    const { user, size } = useTelegramAvatar()
    user.value = null
    size.value = 128
    const { avatarUrl } = useTelegramAvatar()
    expect(avatarUrl.value).toBe('')
  })

  it('should return default avatar if user has no id', async () => {
    const { user, avatarUrl, size } = useTelegramAvatar()
    user.value = { ...mockUser, id: 0 }
    await nextTick()

    expect(avatarUrl.value).toBe('/default-avatar.png')
  })

  it('should build avatar url correctly when user has id', async () => {
    const { user, avatarUrl, size } = useTelegramAvatar()
    user.value = mockUser
    await nextTick()
    expect(avatarUrl.value).toBe(
      'https://example.com/avatars/12345.png?sizePx=128'
    )

    size.value = 256
    await nextTick()
    expect(avatarUrl.value).toBe(
      'https://example.com/avatars/12345.png?sizePx=256'
    )
  })

  it('should initialize user from Telegram WebApp on mount', async () => {
    ;(global as any).window.Telegram.WebApp = {
      initDataUnsafe: {
        user: mockUser,
      },
    }
    const { user, avatarUrl, initFromWebApp } = useTelegramAvatar()
    initFromWebApp()
    await nextTick()
    expect(user.value).toEqual(mockUser)
    expect(avatarUrl.value).toBe(
      'https://example.com/avatars/12345.png?sizePx=128'
    )
  })

  it('should not set user if Telegram WebApp has no user', async () => {
    ;(global as any).window.Telegram.WebApp = {
      initDataUnsafe: {},
    }
    const { user, avatarUrl, initFromWebApp } = useTelegramAvatar()
    initFromWebApp()
    await nextTick()
    expect(user.value).toBeNull()
    expect(avatarUrl.value).toBe('')
  })

  it('should update avatarUrl when size changes after user is set', async () => {
    const { user, avatarUrl, size } = useTelegramAvatar()
    user.value = mockUser
    size.value = 64
    await nextTick()
    expect(avatarUrl.value).toBe(
      'https://example.com/avatars/12345.png?sizePx=64'
    )
  })
})
