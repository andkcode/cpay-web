import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useAuthApi } from '../composables/useAuthApi'
import { $fetch } from 'ofetch'

vi.mock('#app', () => ({
  useRuntimeConfig: () => ({
    public: { apiBase: 'https://api.test', botSecret: 'secret' },
  }),
  useState: (key: string, init: () => any) => ({ value: init() }),
}))

vi.mock('ofetch', () => ({
  $fetch: vi.fn(),
}))

vi.mock('vue-tg', () => ({
  useWebApp: vi.fn(),
}))

// Моки Nuxt 3 API
vi.stubGlobal('useRuntimeConfig', () => ({
  public: { apiBase: 'https://api.test', botSecret: 'secret' },
}))

vi.stubGlobal('useState', (key: string, initializer: () => any) => {
  const state = { value: initializer() }
  return state
})

vi.stubGlobal('process', { client: true })

describe('useAuthApi', () => {
  let auth: ReturnType<typeof useAuthApi>
  const mockLocalStorage: Record<string, string> = {}

  beforeEach(() => {
    // Мок localStorage
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => mockLocalStorage[key] ?? null,
      setItem: (key: string, value: string) => {
        mockLocalStorage[key] = value
      },
      removeItem: (key: string) => {
        delete mockLocalStorage[key]
      },
    })
    for (const key in mockLocalStorage) delete mockLocalStorage[key]
    auth = useAuthApi()
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should initialize jwt and telegramUser from localStorage', () => {
    mockLocalStorage['jwt'] = 'stored-token'
    mockLocalStorage['telegramUser'] = JSON.stringify({
      id: 1,
      first_name: 'John',
    })
    auth = useAuthApi()
    expect(auth.jwt.value).toBe('stored-token')
    expect(auth.telegramUser.value).toEqual({ id: 1, first_name: 'John' })
  })

  it('should store and retrieve token correctly', () => {
    auth.jwt.value = 'new-token'
    expect(auth.getToken()).toBe('new-token')
  })

  it('should detect Telegram user from webApp', async () => {
    const user = { id: 2, first_name: 'Alice' }
    const useWebApp = (await import('vue-tg')).useWebApp as unknown as () => any
    useWebApp.mockReturnValue({ initDataUnsafe: { user } })

    const detected = await auth.detectTelegramUser()
    expect(detected).toEqual({
      id: 2,
      first_name: 'Alice',
      last_name: undefined,
      username: undefined,
      language_code: undefined,
    })
    expect(localStorage.getItem('telegramUser')).toBe(JSON.stringify(detected))
  })

  it('should fallback to stored telegramUser if webApp has no user', async () => {
    auth.telegramUser.value = { id: 5 }
    const useWebApp = (await import('vue-tg')).useWebApp as unknown as () => any
    useWebApp.mockReturnValue({ initDataUnsafe: {} })

    const detected = await auth.detectTelegramUser()
    expect(detected).toEqual({ id: 5 })
  })

  it('should return null if no user anywhere', async () => {
    auth.telegramUser.value = null
    const useWebApp = (await import('vue-tg')).useWebApp as unknown as () => any
    useWebApp.mockReturnValue({ initDataUnsafe: {} })

    const detected = await auth.detectTelegramUser()
    expect(detected).toBeNull()
  })

  it('should issue secure JWT and store token', async () => {
    const user = { id: 1, first_name: 'Test' }

    // Mock useWebApp to return a user
    const { useWebApp } = await import('vue-tg')
    ;(useWebApp as any).mockReturnValue({
      initDataUnsafe: { user },
    })

    // Mock the JWT request
    ;($fetch as unknown as vi.Mock).mockResolvedValueOnce({
      data: { bearer: 'jwt-token', expiresAt: Date.now() + 1000 },
    })

    const tokenData = await auth.issueSecureJwt()

    expect(tokenData.bearer).toBe('jwt-token')
    expect(auth.jwt.value).toBe('jwt-token')
    expect(localStorage.getItem('jwt')).toBe('jwt-token')
  })

  it('should issue secure JWT and store token', async () => {
    const user = { id: 1, first_name: 'Test' }

    // Mock useWebApp to return a user
    const { useWebApp } = await import('vue-tg')
    ;(useWebApp as any).mockReturnValue({
      initDataUnsafe: { user },
    })

    // Mock the JWT request
    ;($fetch as unknown as vi.Mock).mockResolvedValueOnce({
      data: { bearer: 'jwt-token', expiresAt: Date.now() + 1000 },
    })

    const tokenData = await auth.issueSecureJwt()

    expect(tokenData.bearer).toBe('jwt-token')
    expect(auth.jwt.value).toBe('jwt-token')
    expect(localStorage.getItem('jwt')).toBe('jwt-token')
  })

  it('should fetchWithJwt correctly', async () => {
    auth.jwt.value = 'token123'
    ;($fetch as unknown as vi.Mock).mockResolvedValueOnce({ data: 'ok' })

    const result = await auth.fetchWithJwt('/test')
    expect($fetch).toHaveBeenCalledWith(expect.stringContaining('/test'), {
      headers: { Authorization: 'Bearer token123' },
    })
    expect(result.data).toBe('ok')
  })

  it('should throw if fetchWithJwt called without token', async () => {
    auth.jwt.value = ''
    await expect(auth.fetchWithJwt('/test')).rejects.toThrow(
      'No JWT token available'
    )
  })

  it('should checkToken and return expired state', async () => {
    ;($fetch as unknown as vi.Mock).mockResolvedValueOnce({
      data: { expired: true },
    })
    const result = await auth.checkToken('token')
    expect(result).toBe(true)
  })

  it('should refresh token if not expired', async () => {
    auth.jwt.value = 'token123'
    ;($fetch as unknown as vi.Mock).mockResolvedValueOnce({
      data: { expired: false },
    })
    const result = await auth.refreshTokenIfNeeded()
    expect(result).toBe(true)
    expect(auth.jwt.value).toBe('token123')
  })

  it('should refresh token if expired', async () => {
    auth.jwt.value = 'old-token'

    auth.telegramUser.value = { id: 1, first_name: 'Test' }

    const { useWebApp } = await import('vue-tg')
    ;(useWebApp as any).mockReturnValue({ initDataUnsafe: {} })
    ;($fetch as unknown as vi.Mock)
      .mockResolvedValueOnce({ data: { expired: true } }) // checkToken
      .mockResolvedValueOnce({
        data: { bearer: 'new-token', expiresAt: Date.now() + 1000 },
      })

    const result = await auth.refreshTokenIfNeeded()

    expect(result).toBe(true)
    expect(auth.jwt.value).toBe('new-token')
    expect(localStorage.getItem('jwt')).toBe('new-token')
  })

  it('should refresh token if expired and actually update jwt', async () => {
    const { useWebApp } = await import('vue-tg')
    ;(useWebApp as any).mockReturnValue({
      initDataUnsafe: { user: { id: 1, first_name: 'Test' } },
    })

    auth.jwt.value = 'old-token'
    ;($fetch as unknown as vi.Mock)
      .mockResolvedValueOnce({ data: { expired: true } })
      .mockResolvedValueOnce({
        data: { bearer: 'new-token', expiresAt: Date.now() + 1000 },
      })

    const result = await auth.refreshTokenIfNeeded()

    expect(result).toBe(true)

    expect(auth.jwt.value).toBe('new-token')
    expect(localStorage.getItem('jwt')).toBe('new-token')
  })
})
