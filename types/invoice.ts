// types/invoice.ts
// Общие типы — single source of truth для интерфейсов, экспортируемые и используемые в store и composables

export interface InvoiceRequest {
  customerId: string
  amount: number
  currency: string
  dueDate: string // ISO date string
  items?: InvoiceItem[]
  notes?: string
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
  publicId: string
  customerId: string
  status: string
  amount: number
  currency: string
  dueDate: string
  createdAt: string
  updatedAt: string
  items?: InvoiceItem[]
  notes?: string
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
