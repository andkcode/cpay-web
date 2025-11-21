// types/invoice.ts
// Общие типы — single source of truth для интерфейсов, экспортируемые и используемые в store и composables

export interface InvoiceRequest {
  tokenSymbol: string
  description: string
  amount: number
}

/**
 * Individual line item in an invoice
 */
export interface InvoiceItem {
  description: string
  quantity: number
  unitPrice: number
  total?: number
}

/**
 * Response object for an invoice
 */
export interface Invoice {
  id: number
  publicId: string
  token: string
  activatedByTelegramId: number
  activatedByUsername: string
  amount: number
  description: string
  createdAt: string
  creatorTelegramId: number
  creatorTelegramUsername: string
  expiresAt: string
  statusInvoice: string
}

export interface InvoiceSingleResponse {
  status: string
  data: Invoice
  message?: string
}

export interface InvoiceListResponse {
  status: string
  data: Invoice[]
  message?: string
}
