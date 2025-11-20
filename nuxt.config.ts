export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:9091/api/v1',
      tokenImagesBase: '/api/images/tokens/',
      botSecret: process.env.NUXT_PUBLIC_BOT_SECRET || 'some_test_token',
      devMode: process.env.NUXT_PUBLIC_DEV_MODE === 'true',
      devTelegramId: process.env.NUXT_PUBLIC_DEV_TELEGRAM_ID || null,
    },
  },

  vite: {
    server: {
      proxy: {
        '/api/images/tokens/': 'http://localhost:9091/images/tokens/',
      },
    },
  },

  pages: true,

  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
    },
  },

  plugins: [
    '../plugins/initAuth.client.ts',
    '../plugins/persistedState.client.ts',
    '../plugins/history-store.client.ts',
  ],

  modules: [
    '@nuxt/image',
    '@nuxt/ui',
    '@nuxt/icon',
    '@nuxt/fonts',
    '@pinia/nuxt',
    '@nuxtjs/i18n',
    '@nuxtjs/color-mode',
    'nuxt-toast',
    // 'nuxt-security',
    'nuxt-swiper',
    '@nuxtjs/seo',
    '@nuxt/test-utils/module',
    'nuxt-cron',
  ],

  i18n: {
    defaultLocale: 'en',
    strategy: 'no_prefix',
    langDir: '../locales/',
    lazy: true,
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_redirected',
      redirectOn: 'root',
    },
    baseUrl: 'https://cpay-mini-app.netlify.app',
    locales: [
      { code: 'en', iso: 'en', name: 'English', language: 'en-US', file: 'en.json' },
      { code: 'es', iso: 'es', name: 'Español', language: 'es-ES', file: 'es.json' },
      { code: 'pt', iso: 'pt', name: 'Português', language: 'pt-BR', file: 'pt.json' },
      { code: 'ru', iso: 'ru', name: 'Русский', language: 'ru-RU', file: 'ru.json' },
      { code: 'zh', iso: 'zh', name: '中文', language: 'zh-CN', file: 'zh.json' },
      { code: 'ar', iso: 'ar', name: 'العربية', language: 'ar-AR', file: 'ar.json' },
    ],
  },

  css: ['~/assets/css/main.css'],

  postcss: {
    plugins: {
      '@tailwindcss/postcss': {},
      autoprefixer: {},
    },
  },

  security: {
    headers: {
      contentSecurityPolicy: {
        'default-src': ["'self'"],
        'script-src': [
          "'self'",
          "'unsafe-inline'",
          "http://localhost:9091",
          'https://telegram.org',
          "'nonce-telegram-web-app'",
          "'sha256-n9bStvNIImG+4oVoAMrvKX/V5R5UovVgWLC5aLtdDZo='",
          "'sha256-3XXqWxI9OTxtuDlp6lPd/HCl8h/55xBZ5KCDXGLEL1g='",
          "'sha256-PNbOhyo/90mlOTzddmadkebIRFEXmlBVQ7uPC8R1qk='",
          "'sha256-vfmkgeJHzpIa0hOTii+o2j2q0uR9M3/uSBMEsFp8/e4='",
        ],
        'script-src-elem': [
          "'self'",
          "'unsafe-inline'",
          'https://telegram.org',
          "http://localhost:9091",
          "'nonce-telegram-web-app'",
        ],
        'img-src': [
          "'self'",
          'data:',
          'https:',
          "http://localhost:9091",
          'https://api.iconify.design',
          'https://www.gravatar.com',
          'https://*.netlify.app',
        ],
        'frame-ancestors': [
          "'self'",
          'https://web.telegram.org',
          "http://localhost:9091",
          'https://*.telegram.org',
          'https://*.t.me',
          'https://cpay-mini-app.netlify.app',
        ],
        'connect-src': [
          "'self'",
          "http://localhost:9091",
          'https://cpay-mini-app.netlify.app',
          'https:',
          'wss:',
          'ws:',
          'data:',
          'https://api.iconify.design',
        ],
      },
    },
  },

  image: {
    domains: ['www.rapid7.com', 'www.gravatar.com'],
    netlify: {
      baseURL: process.env.NUXT_PUBLIC_SITE_URL,
    },
    providers: {
      gravatar: {
        provider: 'netlify',
        options: {
          baseURL: 'https://www.gravatar.com',
        },
      },
    },
  },

  cron: {
    jobs: [
      {
        name: 'generate-questions-hourly',
        schedule: '0 * * * *',
        command: async () => {
          await $fetch('server/api/cron/generate-questions', { method: 'POST' })
        },
      },
    ],
  },
})