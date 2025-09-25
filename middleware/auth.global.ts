import { useAuthApi } from '~/composables/useAuthApi'

export default defineNuxtRouteMiddleware(async (to) => {
  // Skip auth check for public routes if any
  const publicRoutes = ['/login', '/error']
  if (publicRoutes.includes(to.path)) {
    return
  }

  const { refreshTokenIfNeeded } = useAuthApi()
  
  try {
    const isValid = await refreshTokenIfNeeded()
    if (!isValid) {
      // Handle invalid token - redirect to error page or reload
      if (process.client) {
        window.location.reload()
      }
    }
  } catch (error) {
    console.error('Auth check failed:', error)
    // Handle error - redirect to error page or reload
    if (process.client) {
      window.location.reload()
    }
  }
})