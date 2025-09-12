import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'
import type { CheckRequest, CheckResponse } from '~/types/invoice'

export function useCheckApi() {
  const config = useRuntimeConfig()
  const { getToken } = useAuthApi()

  const fetchWithAuth = async <T = any>(url: string, options: RequestInit = {}): Promise<{ status: string; data?: T; message?: string }> => {
    try {
      const token = getToken()
      if (!token) throw new Error('JWT token not available')

      return await $fetch(url, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      })
    } catch (err: any) {
      console.error('API fetch error:', err)
      return { status: 'error', message: err.message || 'API request failed' }
    }
  }

  const createCheck = async (payload: CheckRequest) => {
    return fetchWithAuth<CheckResponse>(`${config.public.apiBase}/checks/create`, {
      method: 'POST',
      body: payload,
    })
  }

  const activateCheck = async (publicId: string) => {
    return fetchWithAuth<CheckResponse>(`${config.public.apiBase}/checks/activate?publicId=${publicId}`, {
      method: 'POST',
    })
  }

  const cancelCheck = async (publicId: string) => {
    return fetchWithAuth<CheckResponse>(`${config.public.apiBase}/checks/cancel?publicId=${publicId}`, {
      method: 'POST',
    })
  }

  const getCheckById = async (publicId: string) => {
    return fetchWithAuth<CheckResponse>(`${config.public.apiBase}/checks/${publicId}`, {
      method: 'GET',
    })
  }

  const getChecksByStatus = async (status: string) => {
    return fetchWithAuth<CheckResponse[]>(`${config.public.apiBase}/checks/status?status=${status}`, {
      method: 'GET',
    })
  }

  const getUserChecks = async () => {
    return fetchWithAuth<CheckResponse[]>(`${config.public.apiBase}/checks/user`, {
      method: 'GET',
    })
  }

  return {
    createCheck,
    activateCheck,
    cancelCheck,
    getCheckById,
    getChecksByStatus,
    getUserChecks,
  }
}
