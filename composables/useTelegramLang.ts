export const useTelegramLang = () => {
  const i18n = useI18n()
  const supported = ['en', 'es', 'pt', 'ru', 'zh', 'ar']

  const initLanguage = async () => {
    if (process.server) return

    const tgLang = window?.Telegram?.WebApp?.initDataUnsafe?.user?.language_code
    const normalized = tgLang && supported.includes(tgLang) ? tgLang : 'en'
    const stored = localStorage.getItem('lang')
    const langToSet = stored || normalized

    console.log('[i18n] Initializing language:', langToSet)
    
    await i18n.setLocale(langToSet)
    localStorage.setItem('lang', langToSet)
  }

  const changeLanguage = async (lang: string) => {
    if (!supported.includes(lang)) return
    
    await i18n.setLocale(lang)
    localStorage.setItem('lang', lang)
  }

  return {
    initLanguage,
    changeLanguage,
    currentLocale: i18n.locale,
    availableLocales: supported
  }
}