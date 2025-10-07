// client-side only
export default defineNuxtPlugin(async (nuxtApp) => {
  const i18n = nuxtApp.$i18n
  if (!i18n) return

  const tgLang = window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code
  const supported = ['en', 'es', 'pt', 'ru', 'zh', 'ar']
  const normalized = supported.includes(tgLang) ? tgLang : 'en'

  const stored = localStorage.getItem('lang')
  const langToSet = stored || normalized

  try {
    // dynamically fetch JSON and set locale
    await i18n.setLocale(langToSet)
    localStorage.setItem('lang', langToSet)
    console.log('[i18n] Locale set to', langToSet)
  } catch (err) {
    console.error('[i18n] Failed to set locale:', err)
  }
})
