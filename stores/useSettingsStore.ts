import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export const useSettingsStore = defineStore('settings', () => {
  const showBalance = ref(localStorage.getItem('showBalance') === 'true' ? true : true)

  watch(showBalance, (val) => {
    localStorage.setItem('showBalance', val.toString())
  })

  return { showBalance }
})
