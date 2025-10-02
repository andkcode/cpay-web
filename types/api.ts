
export interface BalanceResponse {
  available: Record<string, string> 
  locked: Record<string, string>
}

export interface BaseResponse<T> {
  success: boolean
  message?: string
  data: T
}
