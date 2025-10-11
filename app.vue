<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>

<script setup lang="ts">
import { onMounted, nextTick } from 'vue'
import { useAuthStore } from '~/stores/auth'

// Ensure Telegram SDK is loaded
useHead({
  script: [
    {
      src: 'https://telegram.org/js/telegram-web-app.js',
      defer: true,
    }
  ]
})

const authStore = useAuthStore()

// Wait for everything to load before initializing auth
onMounted(async () => {
  // Wait for next tick to ensure DOM is ready
  await nextTick()
  
  // Small delay to ensure Telegram SDK is loaded
  await new Promise(resolve => setTimeout(resolve, 100))
  
  console.log('[App] Mounted - initializing auth')
  
  try {
    // Step 1: Detect Telegram user
    const user = await authStore.detectTelegramUser()
    
    if (!user) {
      console.warn('[App] No Telegram user detected - running in development mode?')
      return
    }
    
    // Step 2: Check if we already have a valid token
    const hasValidToken = await authStore.checkToken()
    
    if (hasValidToken) {
      console.log('[App] Valid token exists')
      return
    }
    
    // Step 3: Issue new JWT if needed
    console.log('[App] Issuing new JWT')
    await authStore.issueSecureJwt()
    
  } catch (error) {
    console.error('[App] Auth initialization failed:', error)
    // Don't throw - let the app continue without auth
  }
})
</script>