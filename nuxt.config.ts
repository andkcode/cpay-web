export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  runtimeConfig: {
    public: {
      apiBase: process.env.API_BASE || 'https://cpay-api-4fyr.onrender.com/api/v1',
      tokenImagesBase: '/api/images/tokens/',
      botSecret: process.env.BOT_SECRET || 'some_test_token',
    },
  },

  vite: {
    server: {
      proxy: {
        '/api/images/tokens/': 'https://cpay-api-4fyr.onrender.com/images/tokens/',
        '/avatars/': 'https://cpay-api-4fyr.onrender.com/avatars/',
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
    '../plugins/history-store.client.ts',
    '../plugins/initAuth.client.ts',
    '../plugins/persistedState.client.ts'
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
          'https://telegram.org',
          "'nonce-telegram-web-app'",
          'https://cpay-api-4fyr.onrender.com',
          "'sha256-n9bStvNIImG+4oVoAMrvKX/V5R5UovVgWLC5aLtdDZo='",
          "'sha256-3XXqWxI9OTxtuDlp6lPd/HCl8h/55xBZ5KCDXGLEL1g='",
          "'sha256-PNbOhyo/90mlOdTzddmadkebIRFEXmlBVQ7uPC8R1qk='",
          "'sha256-vfmkgeJHzpIa0hOTii+o2j2q0uR9M3/uSBMEsFp8/e4='",
        ],
        'script-src-elem': [
          "'self'",
          "'unsafe-inline'",
          'https://telegram.org',
          'https://cpay-api-4fyr.onrender.com',
          "'nonce-telegram-web-app'",
        ],
        'img-src': [
          "'self'",
          'data:',
          'https:',
          'https://api.iconify.design',
          'https://cpay-api-4fyr.onrender.com',
          'https://www.gravatar.com',
          'https://*.netlify.app',
        ],
        'frame-ancestors': [
          "'self'",
          'https://web.telegram.org',
          'https://*.telegram.org',
          'https://*.t.me',
          'https://cpay-mini-app.netlify.app',
        ],
        'connect-src': [
          "'self'",
          'https://cpay-api-4fyr.onrender.com',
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
