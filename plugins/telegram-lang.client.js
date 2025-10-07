// plugins/telegram-lang.client.js
export default defineNuxtPlugin(async (nuxtApp) => {
  // Wait until i18n is injected
  const i18n = nuxtApp.$i18n
  if (!i18n) return

  // Get Telegram user's language
  const tgLang = window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code
  const supported = ['en', 'es', 'pt', 'ru', 'zh', 'ar']
  const normalized = supported.includes(tgLang) ? tgLang : 'en'

  try {
    // ✅ Use i18n.setLocale() which automatically lazy-loads JSON
    await i18n.setLocale(normalized)

    // Save for later use
    localStorage.setItem('lang', normalized)
  } catch (err) {
    console.error('[i18n] Failed to set Telegram locale:', err)
  }
})
