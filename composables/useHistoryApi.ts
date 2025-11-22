// composables/useHistoryApi.ts
import { ref, computed, shallowRef, type Ref } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'
import { useTokenApi } from '@/composables/useTokenApi'
import { useI18n } from 'vue-i18n'
import type { DepositItem } from '@/stores/useHistoryStore'
import type { Invoice } from '~/types/invoice'

export type TransactionType = 'deposit' | 'withdrawal' | 'invoice' | 'check'

export interface TransactionUI {
  id: number
  publicId: string
  amount: number
  chain: string
  note: string
  description: string
  token: string
  tokenId: number
  tokenPrice: number
  date: string
  status: string
  statusCheck: string
  statusInvoice: string
  address: string
  txHash: string
  expiresAt: string
  type: TransactionType
  creatorTelegramId?: number
  creatorTelegramUsername?: string
  activatedByTelegramId?: number
  activatedByUsername?: string
  senderId?: number
  receiverId?: number
}

/**
 * Internal cache shape keyed by tokenId
 */
interface TransactionCache {
  [tokenId: number]: {
    data: TransactionUI[]
    lastFetched: number
  }
}

/**
 * Generic API response shape used by existing endpoints
 */
interface HistoryResponse<T> {
  status: string
  statusCheck?: string
  data: T
  message?: string
}

/**
 * Small centralized error handler for API errors to keep behavior consistent.
 */
function handleApiError(err: unknown): Error {
  // Normalize unknown error into Error with message
  if (err instanceof Error) return err
  try {
    return new Error(String((err as any)?.message ?? JSON.stringify(err)))
  } catch {
    return new Error('Unknown API error')
  }
}

export function useHistoryApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()
  const tokenApi = useTokenApi()
  const { locale } = useI18n()

  // Reactive state
  const transactions: Ref<TransactionUI[]> = ref([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const cache: TransactionCache = {}
  const TTL_MS = 1000 * 60 * 5 // 5 minutes

  // --- Utilities ---
  function buildQuery(params: Record<string, unknown>): string {
    const qs = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        qs.append(key, String(value))
      }
    }
    return qs.toString() ? `?${qs.toString()}` : ''
  }

  function isCacheValid(tokenId: number): boolean {
    const item = cache[tokenId]
    return !!item && Date.now() - item.lastFetched < TTL_MS
  }

  function normalizeStatus(s: unknown): string {
    if (s === undefined || s === null || s === '') return ''
    return String(s).trim().toLowerCase()
  }

  // Helper to safely read fields from a raw API object
  type RawTx = Record<string, unknown>
  const read = <T = unknown>(obj: RawTx, keys: (string | number)[], fallback?: T): T | undefined => {
    for (const k of keys) {
      if (k in obj) {
        return obj[k] as T
      }
    }
    return fallback
  }

  // Map various possible shapes of back-end transaction objects to TransactionUI
  const mapTx = (
    txRaw: RawTx,
    type: TransactionType,
    tokenSymbol: string,
    tokenIdFromArg: number
  ): TransactionUI => {
    const senderCandidate = read(txRaw, ['senderId', 'fromUserId', 'creatorTelegramId', 'creator_id', 'from'])
    const receiverCandidate = read(txRaw, ['receiverId', 'toUserId', 'activatedByTelegramId', 'activated_by', 'to'])

    // Read different status fields based on transaction type
    let rawStatus: unknown
    let rawStatusCheck: unknown
    let rawStatusInvoice: unknown

    if (type === 'check') {
      rawStatusCheck = read(txRaw, ['statusCheck', 'status_check', 'status', 'state'], '')
      rawStatus = rawStatusCheck
    } else if (type === 'invoice') {
      rawStatusInvoice = read(txRaw, ['statusInvoice', 'status_invoice', 'status', 'state'], '')
      rawStatus = rawStatusInvoice
    } else {
      rawStatus = read(txRaw, ['status', 'state'], '')
    }

    const symbol = read<string>(txRaw, ['token', 'tokenSymbol', 'token_symbol'], tokenSymbol) ?? tokenSymbol ?? ''
    const id = read<number | string>(txRaw, ['id', 'txId', 'transaction_id'], '') as number | string
    const chain = read<string>(txRaw, ['chain', 'network', 'blockchain', 'chain_name'], '') ?? ''
    const publicId = read<string>(txRaw, ['publicId', 'public_id'], '') ?? ''
    const amount = Number(read(txRaw, ['amount', 'value'], 0) as unknown) || 0
    const note = read<string>(txRaw, ['note'], '') ?? ''
    const description = read<string>(txRaw, ['description'], '') ?? ''
    const tokenId = Number(read(txRaw, ['tokenId', 'token_id'], tokenIdFromArg) as unknown) || Number(tokenIdFromArg || 0)
    const tokenPrice = Number(read(txRaw, ['tokenPrice', 'price', 'token_price'], 0) as unknown) || 0
    const date = (read<string>(txRaw, ['createdAt', 'created_at', 'timestamp'], new Date().toISOString()) ?? '') as string
    const address = read<string>(txRaw, ['depositAddress', 'destinationAddress', 'address'], '') ?? ''
    const txHash = read<string>(txRaw, ['txHash', 'transaction_hash', 'hash'], '')
    const activatedByUsername = read<string>(txRaw, ['activatedByUsername', 'activated_by_username'], '') ?? ''
    const creatorTelegramUsername = read<string>(txRaw, ['creatorTelegramUsername', 'creator_username'], '') ?? ''
    const expiresAt = (read<string>(txRaw, ['expiresAt', 'expires at', 'expires'], new Date().toISOString()) ?? '') as string
    const creatorTelegramId = read<number>(txRaw, ['creatorTelegramId', 'creator_id'], undefined) as number | undefined
    const activatedByTelegramId = read<number>(txRaw, ['activatedByTelegramId', 'activated_by'], undefined) as number | undefined

    const result: TransactionUI = {
      id,
      publicId,
      chain,
      amount,
      note,
      token: symbol,
      tokenId,
      description,
      tokenPrice,
      date,
      status: normalizeStatus(rawStatus),
      statusCheck: normalizeStatus(rawStatusCheck || rawStatus),
      statusInvoice: normalizeStatus(rawStatusInvoice || rawStatus),
      activatedByUsername,
      creatorTelegramUsername,
      creatorTelegramId,
      activatedByTelegramId,
      expiresAt,
      address,
      type,
      txHash
    }
    
    if (creatorTelegramId !== undefined) result.creatorTelegramId = Number(creatorTelegramId)
    if (activatedByTelegramId !== undefined) result.activatedByTelegramId = Number(activatedByTelegramId)
    if (senderCandidate !== undefined) result.senderId = Number(senderCandidate as unknown)
    if (receiverCandidate !== undefined) result.receiverId = Number(receiverCandidate as unknown)

    return result
  }

  // --- Typed endpoint calls ---
  async function getUserDeposits(status?: string, token?: string): Promise<DepositItem[]> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    try {
      const query = buildQuery({ status, token })
      const response = await fetchWithJwt<HistoryResponse<DepositItem[]>>(`/deposits/user${query}`, { method: 'GET' })
      return response?.data ?? []
    } catch (err: unknown) {
      throw handleApiError(err)
    }
  }

  async function getUserWithdrawals(status?: string, token?: string): Promise<Withdrawal[]> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    try {
      const query = buildQuery({ status, token })
      const response = await fetchWithJwt<HistoryResponse<Withdrawal[]>>(`/withdrawals/user${query}`, { method: 'GET' })
      return Array.isArray(response?.data) ? response.data : []
    } catch (err: unknown) {
      throw handleApiError(err)
    }
  }

  async function getUserChecks(statusCheck?: string, token?: string): Promise<Check[]> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    try {
      const query = buildQuery({ statusCheck, token })
      const response = await fetchWithJwt<HistoryResponse<Check[]>>(`/checks/user${query}`, { method: 'GET' })
      return response?.data ?? []
    } catch (err: unknown) {
      throw handleApiError(err)
    }
  }

  async function getUserInvoices(status?: string, token?: string): Promise<Invoice[]> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    try {
      const query = buildQuery({ status, token })
      const response = await fetchWithJwt<HistoryResponse<Invoice[]>>(`/invoices/user${query}`, { method: 'GET' })
      return response?.data ?? []
    } catch (err: unknown) {
      throw handleApiError(err)
    }
  }

  // Public: fetch and normalize all transactions for a tokenId, with caching & forced refresh
  async function fetchTokenTransactions(tokenId: number, options?: { force?: boolean }): Promise<TransactionUI[]> {
    const force = options?.force ?? false

    if (!force && isCacheValid(tokenId)) {
      transactions.value = cache[tokenId].data
      return transactions.value
    }

    if (!isAuthenticated.value) {
      error.value = 'Not authenticated'
      throw new Error('Not authenticated')
    }

    try {
      isLoading.value = true
      error.value = null

      const token = await tokenApi.getTokenById(tokenId)
      if (!token) throw new Error(`Token with ID ${tokenId} not found`)
      const symbol = (token.symbol ?? '') as string
      const tokenPrice = Number(token.price ?? 0) || 0

      // fetch endpoints in parallel
      const [invoices, checks, deposits, withdrawals] = await Promise.all([
        getUserInvoices(undefined, symbol),
        getUserChecks(undefined, symbol),
        getUserDeposits(undefined, symbol),
        getUserWithdrawals(undefined, symbol),
      ])

      // normalize all into TransactionUI
      const txs: TransactionUI[] = [
        ...(Array.isArray(deposits) ? deposits.map((t) => mapTx(t as RawTx, 'deposit', symbol, tokenId)) : []),
        ...(Array.isArray(withdrawals) ? (withdrawals as RawTx[]).map((t) => mapTx(t as RawTx, 'withdrawal', symbol, tokenId)) : []),
        ...(Array.isArray(invoices) ? (invoices as RawTx[]).map((t) => mapTx(t as RawTx, 'invoice', symbol, tokenId)) : []),
        ...(Array.isArray(checks) ? (checks as RawTx[]).map((t) => mapTx(t as RawTx, 'check', symbol, tokenId)) : []),
      ]

      // filter + sort
      const filtered = txs.filter((t) => {
        const matchesSymbol = !symbol || String(t.token).toLowerCase() === String(symbol).toLowerCase()
        const matchesTokenId = !t.tokenId || Number(t.tokenId) === Number(tokenId)
        return matchesSymbol && matchesTokenId
      })

      filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

      const finalTxs = filtered.map((t) => ({ ...t, tokenPrice: t.tokenPrice || tokenPrice }))

      cache[tokenId] = { data: finalTxs, lastFetched: Date.now() }
      transactions.value = finalTxs

      return transactions.value
    } catch (err: unknown) {
      const e = handleApiError(err)
      console.error('[useHistoryApi] fetchTokenTransactions failed:', e)
      error.value = e.message
      transactions.value = []
      return []
    } finally {
      isLoading.value = false
    }
  }

  const detailsCache = new Map<string, { data: TransactionUI; lastFetched: number }>()
  const DETAILS_TTL_MS = 1000 * 60 * 10 // 10 minutes

  /**
   * Fetch detailed transaction data by type and ID (cached)
   */
  async function getTransactionDetails(
    id: number | string,
    type: TransactionType,
    options?: { force?: boolean }
  ): Promise<TransactionUI | null> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')

    const cacheKey = `${type}-${id}`
    const cached = detailsCache.get(cacheKey)
    const isCacheValid = cached && Date.now() - cached.lastFetched < DETAILS_TTL_MS

    if (!options?.force && isCacheValid) {
      return cached.data
    }

    try {
      let endpoint = ''
      switch (type) {
        case 'deposit':
          endpoint = `/deposits/${id}`
          break
        case 'withdrawal':
          endpoint = `/withdrawals/${id}`
          break
        case 'invoice':
          endpoint = `/invoices/${id}`
          break
        case 'check':
          endpoint = `/checks/${id}`
          break
        default:
          throw new Error(`Unknown transaction type: ${type}`)
      }

      const response = await fetchWithJwt<HistoryResponse<RawTx>>(endpoint, { method: 'GET' })
      const raw = response?.data
      if (!raw) return null

      // Detect token context for normalization
      const tokenId = Number(read(raw, ['tokenId', 'token_id'], 0))
      const token = tokenId ? await tokenApi.getTokenById(tokenId) : null
      const symbol = token?.symbol ?? (read<string>(raw, ['token', 'tokenSymbol', 'token_symbol'], '') ?? '')

      const mapped = mapTx(raw, type, symbol, tokenId)
      detailsCache.set(cacheKey, { data: mapped, lastFetched: Date.now() })

      return mapped
    } catch (err) {
      throw handleApiError(err)
    }
  }

  function clearTransactionDetailsCache(type?: TransactionType) {
    if (type) {
      for (const key of detailsCache.keys()) {
        if (key.startsWith(`${type}-`)) detailsCache.delete(key)
      }
    } else {
      detailsCache.clear()
    }
  }

  function clearTransactions(tokenId?: number) {
    if (typeof tokenId === 'number' && cache[tokenId]) delete cache[tokenId]
    else Object.keys(cache).forEach((id) => delete cache[Number(id)])
    transactions.value = []
  }

  function invalidateCache(tokenId?: number) {
    if (typeof tokenId === 'number' && cache[tokenId]) cache[tokenId].lastFetched = 0
    else Object.keys(cache).forEach((id) => (cache[Number(id)].lastFetched = 0))
  }

  // Presentation helpers (pure, deterministic)
  function capitalizeFirst(str: string) {
    if (!str) return ''
    return str.charAt(0).toUpperCase() + str.slice(1)
  }

  function formatDate(date: string) {
    const dateObj = new Date(date)
    if (isNaN(dateObj.getTime())) return date
    const day = dateObj.getDate()
    let month = dateObj.toLocaleString(locale.value, { month: 'short' }).replace(/\.$/, '')
    month = capitalizeFirst(month)
    const hours = dateObj.getHours().toString().padStart(2, '0')
    const minutes = dateObj.getMinutes().toString().padStart(2, '0')
    return `${day} ${month}. ${hours}:${minutes}`
  }

  function formatAmount(amount: number, decimals = 2): string {
    const n = Number(amount || 0)
    if (!isFinite(n)) return (0).toFixed(decimals)
    return n.toFixed(decimals)
  }

  function getTransactionLabel(type: string): string {
    const map: Record<string, string> = {
      deposit: 'Deposit',
      withdrawal: 'Withdrawal',
      invoice: 'Invoice',
      check: 'Check',
    }
    return map[type] || 'Transaction'
  }

  function getTransactionIcon(type: string): string {
    const map: Record<string, string> = {
      deposit: 'radix-icons:arrow-down',
      withdrawal: 'radix-icons:arrow-up',
      invoice: 'radix-icons:file-text',
      check: 'radix-icons:check',
    }
    return map[type] || 'radix-icons:dot-filled'
  }

  function getTransactionSign(tx: TransactionUI, userId?: number) {
    if (!userId) return ''

    if (tx.type === 'check') {
      const isCreator = Number(tx.creatorTelegramId) === Number(userId)
      const isActivator = Number(tx.activatedByTelegramId) === Number(userId)

      if ((tx.statusCheck === 'CANCELLED' || tx.statusCheck === 'Cancelled' || tx.statusCheck === 'cancelled') || (tx.statusCheck === 'EXPIRED' || tx.statusCheck === 'Expired' || tx.statusCheck === 'expired')) return ''
      if (isCreator === isActivator) return ''
      return isCreator ? '-' : isActivator ? '+' : ''
    }

    if (tx.type === 'invoice') {
      const isCreator = Number(tx.creatorTelegramId) === Number(userId)
      const isPayer = Number(tx.activatedByTelegramId) === Number(userId)

      if ((tx.statusInvoice === 'PENDING' || tx.statusInvoice === 'Pending' || tx.statusInvoice === 'pending') || (tx.statusInvoice === 'CANCELLED' || tx.statusInvoice === 'Cancelled' || tx.statusInvoice === 'cancelled')) return ''
      if (isCreator === isPayer) return ''
      return isCreator ? '+' : isPayer ? '-' : ''
    }

    if (tx.type === 'deposit') return '+'
    if (tx.type === 'withdrawal') return '-'

    const sender = tx.senderId ?? tx.creatorTelegramId
    const receiver = tx.receiverId ?? tx.activatedByTelegramId

    if (Number(sender) === Number(userId)) return '-'
    if (Number(receiver) === Number(userId)) return '+'

    return ''
  }


  function getTransactionColor(tx: TransactionUI, userId?: number) {
    const sign = getTransactionSign(tx, userId)

    if (sign === '+') return 'text-green-500'
    if (sign === '-') return 'text-red-500'

    return 'text-white'
  }


  function getStatusLabel(status: string, statusCheck: string, statusInvoice?: string, type?: TransactionType): string {
    let effectiveStatus = normalizeStatus(status)
    
    if (type === 'check' && statusCheck) {
      effectiveStatus = normalizeStatus(statusCheck)
    } else if (type === 'invoice' && statusInvoice) {
      effectiveStatus = normalizeStatus(statusInvoice)
    }
    
    const map: Record<string, string> = {
      pending: 'Pending',
      completed: 'Completed',
      failed: 'Failed',
      expired: 'Expired',
      cancelled: 'Cancelled',
      activated: 'Activated',
      paid: 'Paid',
      unpaid: 'Unpaid',
      unknown: 'Unknown',
    }
    
    return map[effectiveStatus] || 'Unknown'
  }

  function getStatusBgClass(status: string, statusCheck: string, statusInvoice?: string, type?: TransactionType): string {
    let effectiveStatus = normalizeStatus(status)
    
    if (type === 'check' && statusCheck) {
      effectiveStatus = normalizeStatus(statusCheck)
    } else if (type === 'invoice' && statusInvoice) {
      effectiveStatus = normalizeStatus(statusInvoice)
    }
    
    const map: Record<string, string> = {
      pending: 'bg-yellow-600',
      completed: 'bg-blue-800',
      failed: 'bg-red-600',
      expired: 'bg-gray-600',
      activated: 'bg-green-600',
      cancelled: 'bg-red-600',
      paid: 'bg-green-600',
      unpaid: 'bg-yellow-600',
      unknown: 'bg-gray-700',
    }
    
    return map[effectiveStatus] || 'bg-gray-600'
  }

  function getStatusBadgeClass(status: string, statusCheck: string, statusInvoice?: string, type?: TransactionType): string {
    let effectiveStatus = normalizeStatus(status)
    
    if (type === 'check' && statusCheck) {
      effectiveStatus = normalizeStatus(statusCheck)
    } else if (type === 'invoice' && statusInvoice) {
      effectiveStatus = normalizeStatus(statusInvoice)
    }
    
    const map: Record<string, string> = {
      pending: 'bg-yellow-500/20 text-yellow-500',
      failed: 'bg-red-500/20 text-red-500',
      cancelled: 'bg-red-500/20 text-red-500',
      activated: 'bg-green-500/20 text-green-500',
      completed: 'bg-blue-500/20 text-blue-500',
      expired: 'bg-gray-500/20 text-gray-500',
      paid: 'bg-green-500/20 text-green-500',
      unpaid: 'bg-yellow-500/20 text-yellow-500',
      unknown: 'bg-gray-500/20 text-gray-500',
    }
    
    return map[effectiveStatus] || 'bg-gray-500/20 text-gray-500'
  }

  // grouping is pure and memoized via computed in the store; exposing helper
  function groupByDate(list: TransactionUI[]) {
    const groups: Record<string, TransactionUI[]> = {}
    list.forEach((tx) => {
      const dateObj = new Date(tx.date)
      const dateKey = dateObj.toLocaleDateString(locale.value, { month: 'long', day: 'numeric' })
      if (!groups[dateKey]) groups[dateKey] = []
      groups[dateKey].push(tx)
    })
    return Object.entries(groups).map(([date, items]) => ({ date, displayDate: date, items }))
  }

  const hasTransactions = computed(() => transactions.value.length > 0)
  const hasError = computed(() => !!error.value)

  return {
    // state
    transactions: shallowRef(transactions.value) as Ref<TransactionUI[]>, // shallowRef wrapper for consumers that don't need deep reactivity
    isLoading,
    error,
    hasTransactions,
    hasError,

    // API functions
    getUserDeposits,
    getUserWithdrawals,
    getUserChecks,
    getUserInvoices,
    fetchTokenTransactions,
    getTransactionDetails,
    clearTransactionDetailsCache,
    clearTransactions,
    invalidateCache,

    // presentation helpers
    formatDate,
    formatAmount,
    getTransactionLabel,
    getTransactionIcon,
    getTransactionSign,
    getTransactionColor,
    getStatusLabel,
    getStatusBgClass,
    getStatusBadgeClass,
    groupByDate,
  }
}
