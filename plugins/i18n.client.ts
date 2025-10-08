import { watch } from 'vue'

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hooks.hookOnce('app:mounted', () => {
    const i18n = nuxtApp.$i18n

    if (!i18n || !i18n.global) return

    // 1️⃣ Detect Telegram WebApp language
    const tgLang = window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code
    if (tgLang && i18n.global.availableLocales.includes(tgLang)) {
      i18n.global.locale.value = tgLang
    }

    // 2️⃣ Load saved user preference
    const savedLang = localStorage.getItem('userLanguage')
    if (savedLang && i18n.global.availableLocales.includes(savedLang)) {
      i18n.global.locale.value = savedLang
    }

    // 3️⃣ RTL support for Arabic
    watch(i18n.global.locale, (newLocale) => {
      document.documentElement.dir = newLocale === 'ar' ? 'rtl' : 'ltr'
    })
  })
})
