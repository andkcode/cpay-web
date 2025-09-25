// composables/useCheckApi.ts
import { useRuntimeConfig } from '#app'
import { useAuthApi } from './useAuthApi'
import type { CheckRequest, CheckResponse } from '~/types/invoice'

export function useCheckApi() {
  const config = useRuntimeConfig()
  const { getToken, issueSecureJwt } = useAuthApi()

  const getAuthHeaders = async () => {
    let token = getToken()
    if (!token) {
      const issued = await issueSecureJwt()
      token = issued.bearer
    }
    return { Authorization: `Bearer ${token}` }
  }

  const createCheck = async (payload: CheckRequest) => {
    return await $fetch<CheckResponse>(
      `${config.public.apiBase}/checks/create`,
      {
        method: 'POST',
        body: payload,
        headers: await getAuthHeaders(),
      }
    )
  }

  const activateCheck = async (publicId: string) => {
    return await $fetch<CheckResponse>(
      `${config.public.apiBase}/checks/activate?publicId=${publicId}`,
      {
        method: 'POST',
        headers: await getAuthHeaders(),
      }
    )
  }

  const cancelCheck = async (publicId: string) => {
    return await $fetch<CheckResponse>(
      `${config.public.apiBase}/checks/cancel?publicId=${publicId}`,
      {
        method: 'POST',
        headers: await getAuthHeaders(),
      }
    )
  }

  const getCheckById = async (publicId: string) => {
    return await $fetch<CheckResponse>(
      `${config.public.apiBase}/checks/${publicId}`,
      {
        method: 'GET',
        headers: await getAuthHeaders(),
      }
    )
  }

  const getChecksByStatus = async (status: string) => {
    return await $fetch<CheckResponse[]>(
      `${config.public.apiBase}/checks/status?status=${status}`,
      {
        method: 'GET',
        headers: await getAuthHeaders(),
      }
    )
  }

  const getUserChecks = async () => {
    return await $fetch<CheckResponse[]>(
      `${config.public.apiBase}/checks/user`,
      {
        method: 'GET',
        headers: await getAuthHeaders(),
      }
    )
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
