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
    hooks: {
      'prerender:routes'() {
        console.log('[Nitro] Custom prerender hook loaded')
      },
    },
  },

  routeRules: {
    '/**': { prerender: true },
    '/200.html': { prerender: false },
    '/404.html': { prerender: false },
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

  pages: true,

  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'referrer', content: 'strict-origin-when-cross-origin' },
      ],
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

  // ✅ Telegram Mini App compatible security config
  security: {
    headers: {
      contentSecurityPolicy: {
        'default-src': ["'self'"],
        
        // Allow scripts from self, inline, eval, and Telegram
        'script-src': [
          "'self'",
          "'unsafe-inline'",
          "'unsafe-eval'", // Required for Vite HMR and dynamic imports
          'https://telegram.org',
          'https://*.telegram.org',
          'https://cdn.jsdelivr.net',
          'https://api.iconify.design',
          'blob:', // For worker scripts
        ],
        
        // Separate policy for script elements
        'script-src-elem': [
          "'self'",
          "'unsafe-inline'",
          'https://telegram.org',
          'https://*.telegram.org',
          'https://cdn.jsdelivr.net',
          'https://api.iconify.design',
        ],
        
        // Allow connections to APIs and WebSockets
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
        
        // Allow images from anywhere (common for Telegram)
        'img-src': [
          "'self'",
          'data:',
          'blob:',
          'https:',
          'https://api.iconify.design',
          'https://www.gravatar.com',
          'https://*.netlify.app',
          'https://t.me',
          'https://*.telegram.org',
        ],
        
        'style-src': ["'self'", "'unsafe-inline'", 'https:'],
        'font-src': ["'self'", 'https:', 'data:'],
        
        // Critical for Telegram Mini Apps
        'frame-ancestors': [
          "'self'",
          'https://web.telegram.org',
          'https://*.telegram.org',
          'https://*.t.me',
          'https://t.me',
        ],
        
        // Allow web workers
        'worker-src': ["'self'", 'blob:'],
      },

      // Relaxed COOP/COEP for Telegram compatibility
      crossOriginEmbedderPolicy: false, // Disable for Telegram
      crossOriginOpenerPolicy: false, // Disable for Telegram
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
    
    // CORS configuration
    cors: {
      origin: '*',
      methods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      credentials: true,
    },
    
    // Disable some strict checks for Telegram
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

  // Experimental features for better Telegram compatibility
  experimental: {
    payloadExtraction: false,
  },
})