// composables/useCheckApi.ts
import { storeToRefs } from 'pinia'
import { useCheckStore } from '~/stores/check'
import { useAuthApi } from '~/composables/useAuthApi'
import type { CheckRequest, CheckResponse } from '~/stores/check'

/**
 * Composable для работы с Check API.
 * Все операции проходят через Pinia store (useCheckStore)
 * и авторизуются с помощью useAuthApi().
 *
 * ⚠️ Безопасность:
 * - Не хранит токены или приватные ключи.
 * - Авторизация через HttpOnly cookie.
 * - SSR-friendly (не обращается к window напрямую).
 */
export function useCheckApi() {
  const checkStore = useCheckStore()
  const { createCheck, activateCheck, cancelCheck, getCheckById, getChecksByStatus, getUserChecks } =
    checkStore

  const { checks, selectedCheck, loading, error, activeChecks, completedChecks } =
    storeToRefs(checkStore)

  const { detectTelegramUser, issueSecureJwt } = useAuthApi()

  /**
   * Глобальный инициализатор авторизации перед API вызовами.
   * Использует Telegram WebApp + HttpOnly cookie JWT.
   */
  const ensureAuth = async (): Promise<void> => {
    await detectTelegramUser()
    await issueSecureJwt()
  }

  /**
   * Создание нового чека.
   */
  const create = async (payload: CheckRequest): Promise<CheckResponse> => {
    await ensureAuth()
    return await createCheck(payload)
  }

  /**
   * Активация существующего чека по publicId.
   */
  const activate = async (publicId: string): Promise<CheckResponse> => {
    await ensureAuth()
    return await activateCheck(publicId)
  }

  /**
   * Отмена чека (пока он активен).
   */
  const cancel = async (publicId: string): Promise<CheckResponse> => {
    await ensureAuth()
    return await cancelCheck(publicId)
  }

  /**
   * Получение чека по publicId.
   */
  const getById = async (publicId: string): Promise<CheckResponse> => {
    await ensureAuth()
    return await getCheckById(publicId)
  }

  /**
   * Получение всех чеков пользователя.
   */
  const getUser = async (): Promise<CheckResponse[]> => {
    await ensureAuth()
    return await getUserChecks()
  }

  /**
   * Получение чеков по статусу (ACTIVE, COMPLETED и т.д.)
   */
  const getByStatus = async (status: string): Promise<CheckResponse[]> => {
    await ensureAuth()
    return await getChecksByStatus(status)
  }

  return {
    // state refs (reactive)
    checks,
    selectedCheck,
    loading,
    error,
    activeChecks,
    completedChecks,

    // actions
    create,
    activate,
    cancel,
    getById,
    getUser,
    getByStatus,
  }
}
