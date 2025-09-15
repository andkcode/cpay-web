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
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
        }
      ],
      script: [
        {
          src: 'https://telegram.org/js/telegram-web-app.js',
          defer: true,
          crossorigin: 'anonymous',
          nonce: 'telegram-web-app'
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
        'script-src': [
          "'self'",
          "'unsafe-inline'",
          "'unsafe-eval'",
          "https://telegram.org",
          "'strict-dynamic'",
          // Include all your SHA hashes
          "'sha256-n9bStvNIImG+4oVoAMrvKX/V5R5UovVgWLC5aLtdDZo='",
          "'sha256-MiXqkw4gkMNms1SSJgd9b7q5eStJ4D1O9nFQXzFUK4Y='",
          "'sha256-A0CqLhJljBXThS2ll8QXnJbSt5sXgUSLz3Dc6ueYusc='",
          "'sha256-tg0myQ6sUjLT8ddBhnnG+mfnp13lOxGERhtj01KzDK4='",
          "'sha384-gpFMHq23zeyAUj4wtPzLY7vGULkGcaYEpgGyVhYI+L1a/sejApxMhdeHeheyIbfN'",
          "'sha384-J7z54U7Jw2KEmnZ/Crk2VWlvpXmQWwEOW4tdPAlZXxsFc5CeyYoq+e1trr8fc2B/'",
          "'sha256-7QIjPOpXT97VD5NmIGqI7WTiAFunWN1i1ifDHVp5i+g='",
          "'sha256-E2Xke/qIo4kc18dwn0pPgtazWhZPBFPMDV8laBhpdi4='",
          "'sha256-Ya0875G3nVMbVRSLvv8g++/lVnTSPEeTR6UTGkK32Sc='"
        ],
        'script-src-elem': [
          "'self'",
          "'unsafe-inline'",
          "https://telegram.org",
          "'strict-dynamic'"
        ],
        'img-src': [
          "'self'",
          "data:",
          "https:",
          "https://www.gravatar.com",
          "https://posterjack.ca",
          "https://picsum.photos",
          "https://www.rapid7.com",
          "https://*.netlify.app"
        ],
        'connect-src': ["'self'", "https:"],
        'style-src': [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com"
        ],
        'style-src-elem': [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com"
        ],
        'font-src': [
          "'self'",
          "https://fonts.gstatic.com"
        ]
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
