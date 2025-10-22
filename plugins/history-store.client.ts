import { defineNuxtPlugin } from '#app'
import { useHistoryStore } from '@/stores/useHistoryStore'

export default defineNuxtPlugin(() => {
  const historyStore = useHistoryStore()
  historyStore.initializeFromStorage()
})
