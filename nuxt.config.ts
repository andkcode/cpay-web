// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  runtimeConfig: {
    public: {
      apiBase: process.env.API_BASE || 'https://cpay-api-4fyr.onrender.com/api/v1', // proxy by default
      tokenImagesBase: '/api/images/tokens/', // frontend proxy
      botSecret: process.env.BOT_SECRET || 'some_test_token', // must match backend
    }
  },
  vite: {
    server: {
      proxy: {
        '/api/images/tokens/': 'https://cpay-api-4fyr.onrender.com/images/tokens/'
      }
    }
  },
  routeRules: {
    '/api/**': { proxy: 'https://cpay-api-4fyr.onrender.com/api/**' } // dev proxy
  },
  pages: true,
  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
      ],
      meta: [
        {
          'http-equiv': 'Content-Security-Policy',
          content: process.env.NODE_ENV === 'development' 
            ? "default-src * 'unsafe-inline' 'unsafe-eval'"
            : `
                default-src 'self';
                script-src 'self' https://telegram.org 'unsafe-inline' 'unsafe-eval';
                style-src 'self' 'unsafe-inline';
                img-src 'self' data: https:;
                connect-src 'self' https:;
              `.replace(/\s+/g, ' ').trim()
        }
      ]
    },
  },
  modules: [
    '@nuxtjs/kinde',
    '@nuxt/image',
    '@nuxt/ui',
    '@nuxt/icon',
    '@nuxt/fonts',
    '@pinia/nuxt',
    '@nuxtjs/i18n',
    '@nuxtjs/color-mode',
    'nuxt-security',
    'nuxt-swiper',
    '@nuxtjs/seo',
    '@nuxt/test-utils/module',
    'nuxt-cron',
  ],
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
        'img-src': ["'self'", 'https:', 'https://posterjack.ca', 'https://picsum.photos', 'https://www.rapid7.com'],
      }
    }
  },
    image: {
    domains: ['www.rapid7.com']
  },
  i18n: {
    bundle: {
      optimizeTranslationDirective: false,
    },
    locales: [
      { code: 'en', language: 'en-US' },
      { code: 'fr', language: 'fr-FR' }
    ],
    defaultLocale: 'en',
  },
  security: {
  },
  cron: {
    jobs: [
      {
        name: 'generate-questions-hourly',
        schedule: '0 * * * *', 
        command: async () => {
          await $fetch('server/api/cron/generate-questions', { method: 'POST' })
        }
      }
    ]
  }
})
