import { useAuthApi } from '~/composables/useAuthApi'

export default defineNuxtRouteMiddleware(async (to) => {
  // Skip token check during SSR
  if (process.server) return
  
  // Skip auth check for public routes
  const publicRoutes = ['/login', '/error']
  if (publicRoutes.includes(to.path)) return

  const { refreshTokenIfNeeded } = useAuthApi()
  
  try {
    const isValid = await refreshTokenIfNeeded()
    if (!isValid && process.client) {
      window.location.reload()
    }
  } catch (error) {
    console.error('Auth check failed:', error)
    if (process.client) {
      window.location.reload()
    }
  }
})