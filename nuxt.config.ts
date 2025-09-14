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
      ],
      script: [
        {
          src: 'https://telegram.org/js/telegram-web-app.js',
          defer: true,
          crossorigin: 'anonymous',
          nonce: 'telegram-web-app' // Optional: add if you want to use nonces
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
        'script-src': [
          "'self'",
          "'unsafe-inline'",
          "'unsafe-eval'",
          "https://telegram.org",
          "'strict-dynamic'",
          // Add your existing SHA hashes
          "'sha256-n9bStvNIImG+4oVoAMrvKX/V5R5UovVgWLC5aLtdDZo='",
          "'sha256-U7Ck5OOpn2fKAHIExiQ2/mUvRedZlnQvl+e+w1Nly4w='",
          "'sha256-b8qZf/iQ/9JAlpcskaHU/0myEMDVCVyxhEhh47brXgo='",
          "'sha256-xNlbub9bMRDeKFcl/FY44xnYqsJ487WsoPkVD3bQSmA='",
          "'sha384-yD/yGBkRU5rzbi3r3UCMKughqmXxmFyucAL+DdkkUAdi4k0MAPYFZH42ak4Tlq/U'",
          "'sha384-J7z54U7Jw2KEmnZ/Crk2VWlvpXmQWwEOW4tdPAlZXxsFc5CeyYoq+e1trr8fc2B/'",
          "'sha256-7QIjPOpXT97VD5NmIGqI7WTiAFunWN1i1ifDHVp5i+g='",
          "'sha256-oQCcPzyqVBIOQQEiApo2HoS8tKZ0fxVBT9iMyMU4D4Y='" // New hash for inline script
        ],
        'script-src-elem': [
          "'self'",
          "'unsafe-inline'",
          "https://telegram.org",
          "'strict-dynamic'"
        ],
        'style-src': [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com"
        ],
        'font-src': [
          "'self'",
          "https://fonts.gstatic.com"
        ],
        'img-src': [
          "'self'",
          "data:",
          "https:",
          "https://posterjack.ca",
          "https://picsum.photos",
          "https://www.rapid7.com"
        ],
        'connect-src': ["'self'", "https:"]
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
