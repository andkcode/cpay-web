// plugins/auth.client.ts
export default defineNuxtPlugin(async () => {
  // This plugin only runs on client-side (note the .client.ts suffix)
  console.log('[Auth Plugin] Initializing')
  
  // Plugin runs automatically, no need to manually initialize in app.vue
  // Just ensure the store is available
  const authStore = useAuthStore()
  
  // You can add global error handlers here if needed
  return {
    provide: {
      auth: authStore
    }
  }
})