// types/api.ts

export interface BalanceResponse {
  available: Record<string, string>; // string instead of BigDecimal for JSON safety
  locked: Record<string, string>;
}

export interface BaseResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
