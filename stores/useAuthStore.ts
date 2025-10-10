import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useRuntimeConfig, useNuxtApp } from '#app'

/**
 * Типы / интерфейсы
 */

/** Базовая обёртка ответа от backend (универсальная) */
export interface BaseResponse<T = unknown> {
  status: string
  message?: string
  data?: T
  success?: boolean
}

/** Данные, которые выдаёт endpoint при выдаче JWT (если выдаёт) */
export interface IssueResponse {
  // В нашем безопасном подходе сам JWT должен идти в HttpOnly cookie,
  // но backend может вернуть часть метаданных и/или доп. информацию.
  // Не храните bearer-token в localStorage/client state!
  // Если backend всё-таки возвращает token в теле, **не** сохраняйте его в localStorage.
  // Здесь — только для типов.
  bearer?: string
  expiresAt?: number // timestamp ms
}

/** Ответ для /auth/me */
export interface AuthResponse {
  id: number
  username?: string
  firstName?: string
  lastName?: string
  email?: string
  // Доп. поля профиля
  isAdmin?: boolean
  createdAt?: string
}

/** Объект Telegram-пользователя (initDataUnsafe.user) */
export interface TelegramUser {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  language_code?: string
  is_premium?: boolean
}

/** Ответ о статусе токена (если backend предоставляет такой endpoint) */
export interface TokenStatusResponse {
  expired: boolean
}

/**
 * Auth store
 *
 * Важное замечание по безопасности:
 * - НЕ храните приватные ключи, seed-фразы или JWT в localStorage/sessionStorage.
 * - XSS может получить доступ к localStorage; поэтому мы полагаемся на HttpOnly cookie,
 *   которые недоступны JS на клиенте.
 * - В client-side мы храним только non-sensitive метаданные (например, профиль пользователя),
 *   аутентификацию определяем через успешный запрос к /api/auth/me или специальный endpoint.
 */

export const useAuthStore = defineStore('auth', () => {
  const config = useRuntimeConfig()
  const nuxtApp = useNuxtApp()

  // -----------------------
  // State (только данные)
  // -----------------------
  // profile: хранит публичные метаданные о пользователе — НИКАКИХ токенов.
  const profile = ref<AuthResponse | null>(null)

  // флаги состояния
  const isLoading = ref(false)
  const lastError = ref<string | null>(null)

  // Telegran WebApp init data (non-sensitive)
  const telegramUser = ref<TelegramUser | null>(null)

  // -----------------------
  // Getters (derived state)
  // -----------------------
  const isAuthenticated = computed(() => !!profile.value)
  const displayName = computed(() => {
    if (!profile.value) return ''
    return profile.value.username ?? `${profile.value.firstName ?? ''} ${profile.value.lastName ?? ''}`.trim()
  })

  // -----------------------
  // Helpers
  // -----------------------
  /**
   * buildApiUrl - формирует полный путь к API с учетом runtime config
   * (config.public.apiBase должен быть настроен в nuxt.config)
   */
  const buildApiUrl = (path: string) => `${config.public.apiBase?.replace(/\/$/, '') || ''}${path}`

  // Обёртка для $fetch с обработкой ошибок
  const safeFetch = async <T = unknown>(endpoint: string, options?: Parameters<typeof $fetch>[1]) => {
    try {
      // Используем global $fetch, доступный в Nuxt 3
      return await $fetch<BaseResponse<T>>(endpoint, options)
    } catch (err: any) {
      // стандартное поведение — возвращаем ошибку наружу
      // но здесь записываем lastError для UI
      lastError.value = err?.message ?? String(err)
      throw err
    }
  }

  // -----------------------
  // Actions (бизнес-логика)
  // -----------------------

  /**
   * initFromServer - попытка инициализировать профиль при SSR/CSR (например, на старте приложения)
   * - Выполняет GET /api/auth/me (или эквивалент), который использует HttpOnly cookie для аутентификации.
   * - Не трогает/не читает токены в localStorage.
   */
  const initFromServer = async (): Promise<void> => {
    isLoading.value = true
    lastError.value = null
    try {
      // Если мы на сервере — всё равно можно вызывать серверные endpoint'ы, но
      // нужно учитывать, что при SSR fetch может не включать cookie клиента.
      // В Nuxt 3, если этот код выполняется на сервере в рамках SSR запроса,
      // можно проксировать запрос через сервер (или использовать server handlers).
      const endpoint = buildApiUrl('/api/auth/me')
      const res = await safeFetch<AuthResponse>(endpoint, {
        method: 'GET',
        // credentials: 'include' — $fetch в Nuxt подхватывает куки автоматически в большинстве конфигов.
        // Если нужно — можно явно указать:
        credentials: 'include',
      })
      if (res?.data) {
        profile.value = res.data
      } else {
        profile.value = null
      }
    } catch (error) {
      // если ошибка — предполагаем, что пользователь не аутентифицирован
      profile.value = null
      // lastError уже установится в safeFetch
    } finally {
      isLoading.value = false
    }
  }

  /**
   * loginWithTelegramInitData
   * - Принимает Telegram WebApp initData (signature-checked string) или init payload,
   *   отправляет /api/auth/login (или /api/auth/secure-jwt) на backend.
   * - Backend должен вернуть HttpOnly cookie (Set-Cookie) с JWT; ответ может содержать профиль.
   *
   * IMPORTANT: initData может содержать чувствительную подпись. Не храните initData в localStorage.
   */
  const loginWithTelegramInitData = async (initData: string): Promise<void> => {
    if (!process.client) {
      // initData приходит с клиента (Telegram WebApp), поэтому запрещаем вызов на сервере.
      throw new Error('loginWithTelegramInitData must be called on the client')
    }

    isLoading.value = true
    lastError.value = null

    try {
      // Пример: отправляем initData, backend проверяет подпись и создает сессию (HttpOnly cookie)
      const endpoint = buildApiUrl('/api/auth/login')
      const res = await safeFetch<AuthResponse>(endpoint, {
        method: 'POST',
        credentials: 'include', // убедиться, что куки обрабатываются
        headers: { 'Content-Type': 'application/json' },
        body: { initData },
      })

      if (res?.data) {
        profile.value = res.data
      } else {
        // backend возможно просто выставил cookie и вернул пустой ответ
        // тогда попытаемся получить профиль через /api/auth/me
        await initFromServer()
      }
    } catch (err) {
      // lastError уже заполнен
      profile.value = null
      throw err
    } finally {
      isLoading.value = false
    }
  }

  /**
   * logout - вызывает backend endpoint, который удаляет HttpOnly cookie (и т.д.)
   */
  const logout = async (): Promise<void> => {
    isLoading.value = true
    lastError.value = null
    try {
      const endpoint = buildApiUrl('/api/auth/logout')
      await safeFetch<void>(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      })
      // После logout очищаем профиль на клиенте
      profile.value = null
    } catch (err) {
      // lastError установлен
      throw err
    } finally {
      isLoading.value = false
    }
  }

  /**
   * refreshSession - (опционально) вызывает /api/auth/refresh чтобы обновить сессию
   * - backend должен выставить новую HttpOnly cookie.
   */
  const refreshSession = async (): Promise<boolean> => {
    isLoading.value = true
    lastError.value = null
    try {
      const endpoint = buildApiUrl('/api/auth/refresh')
      const res = await safeFetch<IssueResponse>(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      })
      // backend может вернуть метаданные; мы просто пробуем получить профиль
      await initFromServer()
      return true
    } catch (err) {
      profile.value = null
      return false
    } finally {
      isLoading.value = false
    }
  }

  /**
   * checkAuthServerSide - быстрый check, можно вызывать на SSR entry для проверки сессии
   * возвращает true, если backend отвечает непустым profile
   */
  const checkAuthServerSide = async (): Promise<boolean> => {
    try {
      await initFromServer()
      return !!profile.value
    } catch {
      return false
    }
  }

  /**
   * detectTelegramWebAppUser (client-only) - попытается прочитать initDataUnsafe.user
   * из Telegram WebApp (если фронт открыт внутри Telegram WebApp).
   *
   * ВАЖНО: initDataUnsafe доступен из глобального Telegram Web App JS. Мы не храним эти данные
   * в localStorage, используем только для one-time login flow.
   */
  const detectTelegramWebAppUser = async (): Promise<TelegramUser | null> => {
    if (!process.client) return null
    try {
      // Доступ к глобальному объекту Telegram WebApp (если он есть)
      // Некоторые интеграции: window.Telegram.WebApp.initDataUnsafe
      // Предохраняемся от ошибок, если объект отсутствует
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      const tg = (window as any)?.Telegram?.WebApp ?? (window as any)?.TelegramWebApp ?? null
      const initDataUnsafe = tg?.initDataUnsafe ?? (tg ? (tg as any) : null)

      const user = initDataUnsafe?.user ?? null

      if (!user) return null

      const result: TelegramUser = {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,
        language_code: user.language_code,
        is_premium: user.is_premium,
      }
      telegramUser.value = result
      return result
    } catch (err) {
      // если не удалось — вернём null
      return null
    }
  }

  // -----------------------
  // Expose
  // -----------------------
  return {
    // state
    profile,
    telegramUser,
    isLoading,
    lastError,

    // getters
    isAuthenticated,
    displayName,

    // actions
    initFromServer,
    loginWithTelegramInitData,
    logout,
    refreshSession,
    checkAuthServerSide,
    detectTelegramWebAppUser,

    // helpers (экспортируются для возможностей тестирования)
    buildApiUrl,
  }
})


/* Пояснения и аргументы проектных решений

Почему не хранить JWT в localStorage/sessionStorage?
localStorage доступен JavaScript — при XSS злоумышленник может его считать и вывести средства/сделать транзакции. HttpOnly cookie защищает от чтения JS, но остаётся риск CSRF — если backend уязвим, нужно реализовать дополнительные меры (SameSite=strict, CSRF tokens для state-changing endpoints). Ты сказал CSRF не нужен, поэтому предполагаем backend настроен безопасно (например, SameSite cookie + проверка origin).

Почему нужна проверка /api/auth/me?
Поскольку токен хранится на сервере (HttpOnly cookie), frontend не может достоверно проверить его наличие. Лучший способ — вызвать защищённый endpoint, который вернёт профиль, если сессия валидна.

Про XSS и UI:
Всё, что потенциально чувствительно (ключи, seed, токены) — не должно храниться в client-side. В коде есть комментарии об этом.

Про SSR:
Store использует process.client там, где требуется доступ к window или к Telegram WebApp. initFromServer можно вызывать и на сервере, но имей в виду, что при SSR запросы должны получать куки клиента (в Nuxt это может потребовать проксирования или server-side forwarding).

Если хочешь, дальше могу:

Добавить поддержку refresh-token flows с подробной обработкой ошибок.

Добавить unit-tests для этого store (Vitest).

Подготовить middleware для Nuxt (server middleware) чтобы пробрасывать cookie и инициализировать auth при SSR.

Адаптировать store под твой существующий backend контракт (например, если у тебя POST /api/auth/secure-jwt вместо /api/auth/login — подправлю пути и тела запросов).

Какой следующий шаг предпочитаешь?

*/