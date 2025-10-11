// nuxt.config.ts
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',

  devtools: { enabled: false },

  // ✅ Netlify Static Build (pre-render fix)
  nitro: {
    preset: 'netlify-static',
    prerender: {
      failOnError: false,
      crawlLinks: true,
      routes: ['/'], // add custom pages here
    },
    hooks: {
      'prerender:routes'() {
        console.log('[Nitro] Custom prerender hook loaded')
      },
    },
  },

  // ✅ Route rules for 200/404
  routeRules: {
    '/**': { prerender: true },
    '/200.html': { prerender: false },
    '/404.html': { prerender: false },
  },

  // ✅ Runtime config
  runtimeConfig: {
    public: {
      apiBase:
        process.env.API_BASE || 'https://cpay-api-4fyr.onrender.com/api/v1',
      tokenImagesBase: '/api/images/tokens/',
      botSecret: process.env.BOT_SECRET || 'some_test_token',
    },
  },

  // ✅ Local proxy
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

  // ✅ App HTML head
  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'referrer', content: 'strict-origin-when-cross-origin' },
      ],
    },
  },

  // ✅ Modules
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

  // ✅ i18n setup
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
      { code: 'en', iso: 'en', name: 'English', file: 'en.json' },
      { code: 'es', iso: 'es', name: 'Español', file: 'es.json' },
      { code: 'pt', iso: 'pt', name: 'Português', file: 'pt.json' },
      { code: 'ru', iso: 'ru', name: 'Русский', file: 'ru.json' },
      { code: 'zh', iso: 'zh', name: '中文', file: 'zh.json' },
      { code: 'ar', iso: 'ar', name: 'العربية', file: 'ar.json' },
    ],
  },

  // ✅ Custom icons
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
      // ❌ Removed invalid ALLOW-FROM (modern browsers ignore it)
      // If you need iframe embedding:
      permissionsPolicy: {
        'fullscreen': '*',
        'microphone': '*',
        'camera': '*',
        'display-capture': '*',
      },
      xXSSProtection: '1; mode=block',
      accessControlAllowOrigin: '*',
      accessControlAllowMethods: 'GET, POST, OPTIONS',
      accessControlAllowHeaders:
        'Content-Type, Authorization, X-Requested-With',
    },
  },

  // ✅ Allowed image domains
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

  // ✅ Cron example
  cron: {
    jobs: [
      {
        name: 'generate-questions-hourly',
        schedule: '0 * * * *',
        command: async () => {
          await $fetch('/api/cron/generate-questions', { method: 'POST' })
        },
      },
    ],
  },
})
