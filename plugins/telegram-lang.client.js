import { defineNuxtPlugin } from '#app'

export default defineNuxtPlugin(async (nuxtApp) => {
  if (process.server) return

  const i18n = nuxtApp.$i18n
  if (!i18n) return

  // Wait for Telegram WebApp to be ready
  await new Promise((resolve) => {
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready()
      setTimeout(resolve, 100) // Small delay to ensure data is available
    } else {
      resolve()
    }
  })

  const tgLang = window?.Telegram?.WebApp?.initDataUnsafe?.user?.language_code
  const supported = ['en', 'es', 'pt', 'ru', 'zh', 'ar']
  const normalized = tgLang && supported.includes(tgLang) ? tgLang : 'en'

  const stored = localStorage.getItem('lang')
  const langToSet = stored || normalized

  console.log('[i18n] Telegram language:', tgLang)
  console.log('[i18n] Setting locale to:', langToSet)

  try {
    // Set locale and wait for it to load
    await i18n.setLocale(langToSet)
    localStorage.setItem('lang', langToSet)
    
    // Force update by setting the locale again after a tick
    nuxtApp.hook('app:mounted', () => {
      i18n.locale.value = langToSet
    })
    
    console.log('[i18n] Locale successfully set to', langToSet)
  } catch (err) {
    console.error('[i18n] Failed to set locale:', err)
  }
})