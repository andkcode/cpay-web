// middleware/telegram.global.ts
export default defineNuxtRouteMiddleware((to, from) => {
  // Only run on client side
  if (process.server) return

  // Check if running in Telegram WebApp
  const isTelegram = window.location.search.includes('tgWebAppData') ||
                     window.Telegram?.WebApp?.initData

  if (isTelegram) {
    console.log('[Telegram Middleware] Running in Telegram WebApp')
    
    // Telegram-specific initialization
    try {
      if (window.Telegram?.WebApp) {
        window.Telegram.WebApp.ready()
        window.Telegram.WebApp.expand()
        console.log('[Telegram Middleware] WebApp initialized')
      }
    } catch (error) {
      console.error('[Telegram Middleware] Initialization error:', error)
    }
  } else {
    console.log('[Telegram Middleware] Not running in Telegram')
  }
})