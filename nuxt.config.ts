export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  nitro: {
    preset: 'netlify-static',
    prerender: {
      crawlLinks: true, // автоматическое сканирование ссылок
      failOnError: false,
      routes: ['/', '/404'], // основные страницы
    },
  },

  routeRules: {
    '/**': { prerender: true },
  },

  // 🔥 Главный момент — создать fallback для SPA навигации
  app: {
    baseURL: '/',
    buildAssetsDir: '/_nuxt/',
  },

  hooks: {
    'nitro:build:public-assets'(ctx) {
      // Создаём redirect fallback для Netlify
      const fs = require('fs')
      const path = require('path')
      const redirectFile = path.join(ctx.outDir, '_redirects')
      fs.writeFileSync(redirectFile, '/*    /index.html   200')
      console.log('✅ Netlify redirect fallback created: /_redirects')
    },
  },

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

  css: ['~/assets/css/main.css'],

  modules: [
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
    'nuxt-cron',
  ],

  i18n: {
    defaultLocale: 'en',
    strategy: 'no_prefix',
    lazy: true,
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'i18n_redirected',
      redirectOn: 'root',
    },
    baseUrl: 'https://cpay-mini-app.netlify.app',
    locales: [
      { code: 'en', iso: 'en', name: 'English', file: 'en.json' },
      { code: 'es', iso: 'es', name: 'Español', file: 'es.json' },
      { code: 'pt', iso: 'pt', name: 'Português', file: 'pt.json' },
      { code: 'ru', iso: 'ru', name: 'Русский', file: 'ru.json' },
      { code: 'zh', iso: 'zh', name: '中文', file: 'zh.json' },
      { code: 'ar', iso: 'ar', name: 'العربية', file: 'ar.json' },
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

  // ✅ Security setup (Telegram + Iconify + Netlify)
  security: {
    headers: {
      contentSecurityPolicy: {
        'default-src': ["'self'"],
        'script-src': [
          "'self'",
          "'unsafe-inline'",
          "'unsafe-eval'",
          'https://telegram.org',
          'https://*.telegram.org',
          'https://cdn.jsdelivr.net',
          'https://api.iconify.design',
        ],
        'connect-src': [
          "'self'",
          'https:',
          'wss:',
          'https://api.iconify.design',
          'https://cpay-api-4fyr.onrender.com',
          'https://api.telegram.org',
        ],
        'img-src': [
          "'self'",
          'data:',
          'https:',
          'https://api.iconify.design',
          'https://www.gravatar.com',
          'https://*.netlify.app',
        ],
        'style-src': ["'self'", "'unsafe-inline'", 'https:'],
        'font-src': ["'self'", 'https:', 'data:'],
        'frame-ancestors': [
          "'self'",
          'https://web.telegram.org',
          'https://*.telegram.org',
          'https://*.t.me',
          'https://t.me',
        ],
      },
      crossOriginEmbedderPolicy: 'require-corp',
      crossOriginOpenerPolicy: 'same-origin',
      crossOriginResourcePolicy: 'cross-origin',
      referrerPolicy: 'strict-origin-when-cross-origin',
      xContentTypeOptions: 'nosniff',
      xFrameOptions: 'ALLOW-FROM https://web.telegram.org',
      xXSSProtection: '1; mode=block',
      accessControlAllowOrigin: '*',
      accessControlAllowMethods: 'GET, POST, OPTIONS',
      accessControlAllowHeaders: 'Content-Type, Authorization, X-Requested-With',
    },
  },

  image: {
    domains: [
      'www.rapid7.com',
      'www.gravatar.com',
      'api.iconify.design',
      'cdn.jsdelivr.net',
    ],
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
