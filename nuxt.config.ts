export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  nitro: {
    preset: 'netlify-static',
    prerender: {
      failOnError: false,
      crawlLinks: true,
      routes: ['/'],
    },
  },

  routeRules: {
    '/**': { prerender: true },
    '/200.html': { prerender: false },
    '/404.html': { prerender: false },
  },

  runtimeConfig: {
    public: {
      // FIXED: Remove /api/v1 from here since it should be added in the actual API calls
      apiBase:
        process.env.NODE_ENV === 'development' 
          ? 'http://localhost:3000' // Use proxy in development
          : process.env.API_BASE || 'https://cpay-api-4fyr.onrender.com',
      tokenImagesBase: '/api/images/tokens/',
      botSecret: process.env.BOT_SECRET || 'some_test_token',
    },
  },

  vite: {
    server: {
      proxy: {
        '/api/images/tokens/': {
          target: 'https://cpay-api-4fyr.onrender.com/images/tokens/',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/images\/tokens/, ''),
        },
        '/avatars/': {
          target: 'https://cpay-api-4fyr.onrender.com',
          changeOrigin: true,
        },
        // Proxy for all API calls in development
        '/api/v1': {
          target: 'https://cpay-api-4fyr.onrender.com',
          changeOrigin: true,
          secure: true,
          cookieDomainRewrite: 'localhost',
        },
      },
    },
  },

  pages: true,

  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'referrer', content: 'strict-origin-when-cross-origin' },
      ],
      script: [
        {
          src: 'https://telegram.org/js/telegram-web-app.js',
          defer: true,
        }
      ]
    },
  },

  modules: [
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
          'blob:',
        ],
        'script-src-elem': [
          "'self'",
          "'unsafe-inline'",
          'https://telegram.org',
          'https://*.telegram.org',
          'https://cdn.jsdelivr.net',
          'https://api.iconify.design',
        ],
        'connect-src': [
          "'self'",
          'https:',
          'wss:',
          'ws:',
          'https://api.iconify.design',
          'https://cpay-api-4fyr.onrender.com',
          'https://api.telegram.org',
          'blob:',
          'data:',
        ],
        'img-src': [
          "'self'",
          'data:',
          'blob:',
          'https:',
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
        'worker-src': ["'self'", 'blob:'],
      },
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: 'cross-origin',
      referrerPolicy: 'strict-origin-when-cross-origin',
      xContentTypeOptions: 'nosniff',
      xXSSProtection: '1; mode=block',
      permissionsPolicy: {
        fullscreen: ['*'],
        microphone: ['*'],
        camera: ['*'],
        'display-capture': ['*'],
      },
    },
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      credentials: true,
    },
    strict: false,
  },

  image: {
    domains: [
      'www.rapid7.com',
      'www.gravatar.com',
      'api.iconify.design',
      'cdn.jsdelivr.net',
    ],
  },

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

  experimental: {
    payloadExtraction: false,
  },
})