export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  runtimeConfig: {
    public: {
      apiBase:
        process.env.API_BASE || 'https://cpay-api-4fyr.onrender.com/api/v1',
      tokenImagesBase: '/api/images/tokens/',
      botSecret: process.env.BOT_SECRET || 'some_test_token',
    },
  },

  vite: {
    server: {
      proxy: {
        '/api/images/tokens/':
          'https://cpay-api-4fyr.onrender.com/images/tokens/',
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

  modules:
    process.env.NODE_ENV === 'development'
      ? [
          '@nuxtjs/kinde',
          '@nuxt/image',
          '@nuxt/ui',
          '@nuxt/icon',
          '@nuxt/fonts',
          '@pinia/nuxt',
          '@nuxtjs/i18n',
          '@nuxtjs/color-mode',
          'nuxt-toast',
          'nuxt-swiper',
          '@nuxtjs/seo',
          '@nuxt/test-utils/module',
          'nuxt-cron',
        ]
      : [
          '@nuxtjs/kinde',
          '@nuxt/image',
          '@nuxt/ui',
          '@nuxt/icon',
          '@nuxt/fonts',
          '@pinia/nuxt',
          '@nuxtjs/i18n',
          '@nuxtjs/color-mode',
          'nuxt-toast',
          'nuxt-security',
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

  icon: {
    customCollections: [
      {
        prefix: 'fa',
        dir: './node_modules/@iconify-json/fa/icons',
      },
    ],
  },

  css: ['~/assets/css/main.css'],

  postcss: {
    plugins: {
      '@tailwindcss/postcss': {},
      autoprefixer: {},
    },
  },

  // ✅ Security configuration
  security:
    process.env.NODE_ENV === 'development'
      ? {
          // Relaxed CSP for dev (Vite HMR, inline scripts)
          headers: {
            contentSecurityPolicy: {
              "default-src": ["'self'"],
              "script-src": [
                "'self'",
                "'unsafe-inline'",
                "'unsafe-eval'",
                "https://telegram.org",
                "https://*.telegram.org",
                "https://api.iconify.design"
              ],
              "connect-src": [
                "'self'",
                "https:",
                "wss:",
                "ws:",
                "data:",
                "https://api.iconify.design",
                "https://cpay-api-4fyr.onrender.com",
                "https://api.telegram.org"
              ],
              "img-src": [
                "'self'",
                "data:",
                "https:",
                "https://api.iconify.design",
                "https://www.gravatar.com"
              ],
              "style-src": ["'self'", "'unsafe-inline'", "https:"],
              "font-src": ["'self'", "https:", "data:"],
              "frame-src": [
                "'self'",
                "https://t.me",
                "https://web.telegram.org"
              ],
            },
            crossOriginEmbedderPolicy: 'require-corp',
            crossOriginOpenerPolicy: 'same-origin',
            crossOriginResourcePolicy: 'same-origin',
            referrerPolicy: 'strict-origin-when-cross-origin',
            xContentTypeOptions: 'nosniff',
            xFrameOptions: 'ALLOW-FROM https://web.telegram.org',
            xXSSProtection: '1; mode=block',
          },
        }
      : {
          // ✅ Strict but Telegram-compatible CSP for production
          headers: {
            contentSecurityPolicy: {
              "default-src": ["'self'"],
              "script-src": [
                "'self'",
                "'unsafe-inline'",
                "'unsafe-eval'",
                "https://telegram.org",
                "https://*.telegram.org",
                "https://cdn.jsdelivr.net",
                "https://api.iconify.design"
              ],
              "connect-src": [
                "'self'",
                "https:",
                "wss:",
                "https://api.iconify.design",
                "https://cpay-api-4fyr.onrender.com",
                "https://api.telegram.org"
              ],
              "img-src": [
                "'self'",
                "data:",
                "https:",
                "https://api.iconify.design",
                "https://www.gravatar.com",
                "https://*.netlify.app"
              ],
              "style-src": ["'self'", "'unsafe-inline'", "https:"],
              "font-src": ["'self'", "https:", "data:"],
              "frame-ancestors": [
                "'self'",
                "https://web.telegram.org",
                "https://*.telegram.org",
                "https://*.t.me",
                "https://t.me"
              ],
            },
            crossOriginEmbedderPolicy: "require-corp",
            crossOriginOpenerPolicy: "same-origin",
            crossOriginResourcePolicy: "same-origin",
            referrerPolicy: "strict-origin-when-cross-origin",
            xContentTypeOptions: "nosniff",
            xFrameOptions: "ALLOW-FROM https://web.telegram.org",
            xXSSProtection: "1; mode=block",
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
          await $fetch('server/api/cron/generate-questions', { method: 'POST' });
        },
      },
    ],
  },
});
