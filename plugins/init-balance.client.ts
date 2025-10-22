/**
 * Nuxt Plugin: Инициализация баланс-стора
 * 
 * 🔹 Автоматически вызывает `__hydrateFromStorage()` при запуске на клиенте
 * 🔹 Готов для расширения — можно добавить другие store
 * 🔹 Безопасная инициализация с логированием
 */

import { defineNuxtPlugin } from '#app'
import { useBalanceStore } from '@/stores/useBalanceStore'

export default defineNuxtPlugin(() => {
  try {
    // Store должен создаваться внутри Nuxt-плагина — Pinia уже инициализирована
    const balanceStore = useBalanceStore()

    // Вызов только на клиенте
    if (process.client) {
      balanceStore.__hydrateFromStorage()

      if (balanceStore.hasBalances) {
        console.info('[InitBalancePlugin] Балансы успешно восстановлены из localStorage')
      } else {
        console.info('[InitBalancePlugin] Нет сохранённых балансов — кэш пуст')
      }
    }
  } catch (err) {
    console.error('[InitBalancePlugin] Ошибка при инициализации balance store:', err)
  }
})
