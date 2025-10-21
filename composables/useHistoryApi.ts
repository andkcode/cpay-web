import { ref, computed } from 'vue'
import { useAuthApi } from '@/composables/useAuthApi'
import { useTokenApi } from '@/composables/useTokenApi'
import { useI18n } from 'vue-i18n'
import type { DepositItem } from '@/stores/useHistoryStore'

export type TransactionType = 'deposit' | 'withdrawal' | 'invoice' | 'check'

export interface TransactionUI {
  id: number | string
  publicId: string
  amount: number
  token: string
  tokenId: number
  tokenPrice: number
  date: string
  status: string
  address: string
  type: TransactionType
  creatorTelegramId?: number
  activatedByTelegramId?: number
  senderId?: number
  receiverId?: number
}

interface TransactionCache {
  [tokenId: number]: {
    data: TransactionUI[]
    lastFetched: number
  }
}

interface HistoryResponse<T> {
  status: string
  statusCheck: string
  data: T
  message?: string
}

export function useHistoryApi() {
  const { fetchWithJwt, isAuthenticated } = useAuthApi()
  const { locale } = useI18n()
  const tokenApi = useTokenApi()

  function buildQuery(params: Record<string, any>): string {
    const qs = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        qs.append(key, String(value))
      }
    }
    return qs.toString() ? `?${qs.toString()}` : ''
  }

  async function getUserDeposits(status?: string, token?: string): Promise<DepositItem[]> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    try {
      const query = buildQuery({ status, token })
      const response = await fetchWithJwt<HistoryResponse<DepositItem[]>>(`/deposits/user${query}`, { method: 'GET' })
      return response?.data ?? []
    } catch (err: any) {
      console.error('getUserDeposits error:', err)
      throw err
    }
  }

  async function getUserWithdrawals(status?: string, token?: string): Promise<any[]> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    try {
      const query = buildQuery({ status, token })
      const response = await fetchWithJwt<HistoryResponse<any[]>>(`/withdrawals/user${query}`, { method: 'GET' })
      return Array.isArray(response?.data) ? response.data : []
    } catch (err: any) {
      console.error('getUserWithdrawals error:', err)
      throw err
    }
  }

  async function getUserChecks(statusCheck?: string, token?: string): Promise<any[]> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    try {
      const query = buildQuery({ statusCheck, token })
      const response = await fetchWithJwt<HistoryResponse<any[]>>(`/checks/user${query}`, { method: 'GET' })
      return response?.data ?? []
    } catch (err: any) {
      console.error('getUserChecks error:', err)
      throw err
    }
  }

  async function getUserInvoices(status?: string, token?: string): Promise<any[]> {
    if (!isAuthenticated.value) throw new Error('Not authenticated')
    try {
      const query = buildQuery({ status, token })
      const response = await fetchWithJwt<HistoryResponse<any[]>>(`/invoices/user${query}`, { method: 'GET' })
      return response?.data ?? []
    } catch (err: any) {
      console.error('getUserInvoices error:', err)
      throw err
    }
  }

  const transactions = ref<TransactionUI[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const cache: TransactionCache = {}

  const hasTransactions = computed(() => transactions.value.length > 0)
  const hasError = computed(() => !!error.value)

  const TTL_MS = 1000 * 60 * 5 // 5 minutes

  const isCacheValid = (tokenId: number) =>
    !!cache[tokenId] && Date.now() - cache[tokenId].lastFetched < TTL_MS

  function normalizeStatus(s: any) {
    if (s === undefined || s === null || s === '') return ''
    return String(s).trim().toLowerCase()
  }

  const mapTx = (tx: any, type: TransactionType, tokenSymbol: string, tokenIdFromArg: number): TransactionUI => {
    // detect sender/receiver from multiple possible fields
    const senderCandidate = tx.senderId ?? tx.fromUserId ?? tx.creatorTelegramId ?? tx.creator_id ?? tx.from
    const receiverCandidate = tx.receiverId ?? tx.toUserId ?? tx.activatedByTelegramId ?? tx.activated_by ?? tx.to

    // For checks, prioritize statusCheck field
    const rawStatus = type === 'check' 
      ? (tx.statusCheck ?? tx.status_check ?? tx.status ?? tx.state)
      : (tx.status ?? tx.state ?? tx.statusCheck ?? tx.status_check)
    
    const rawStatusCheck = tx.statusCheck ?? tx.status_check ?? tx.state ?? tx.status

    const status = normalizeStatus(rawStatus)
    const statusCheck = normalizeStatus(rawStatusCheck)

    const symbol = tx.token ?? tx.tokenSymbol ?? tokenSymbol ?? ''

    return {
      id: tx.id,
      publicId: tx.publicId ?? tx.public_id ?? '',
      amount: Number(tx.amount) || 0,
      token: symbol,
      tokenId: Number(tx.tokenId ?? tokenIdFromArg ?? tx.token_id ?? 0),
      tokenPrice: Number(tx.tokenPrice ?? tx.price ?? tx.tokenPrice ?? 0),
      date: tx.createdAt ?? tx.created_at ?? tx.timestamp ?? new Date().toISOString(),
      status,
      statusCheck,
      address: tx.depositAddress ?? tx.destinationAddress ?? tx.address ?? '',
      type,
      creatorTelegramId: tx.creatorTelegramId ?? tx.creator_id ?? undefined,
      activatedByTelegramId: tx.activatedByTelegramId ?? tx.activated_by ?? undefined,
      ...(senderCandidate ? { senderId: Number(senderCandidate) } : {}),
      ...(receiverCandidate ? { receiverId: Number(receiverCandidate) } : {}),
    }
  }

  async function fetchTokenTransactions(tokenId: number, options?: { force?: boolean }): Promise<TransactionUI[]> {
    const force = options?.force ?? false

    // ✅ Use cache if valid
    if (!force && isCacheValid(tokenId)) {
      transactions.value = cache[tokenId].data
      return transactions.value
    }

    // ✅ Require authentication before proceeding
    if (!isAuthenticated.value) {
      error.value = 'Not authenticated'
      throw new Error('Not authenticated')
    }

    try {
      isLoading.value = true
      error.value = null

      // ✅ Fetch token first — we need its symbol to filter transactions
      const token = await tokenApi.getTokenById(tokenId)
      if (!token) {
        throw new Error(`Token with ID ${tokenId} not found`)
      }

      const symbol = token.symbol ?? ''
      const tokenPrice = Number(token.price ?? 0)

      // ✅ Fetch all history endpoints in parallel
      const [invoices, checks, deposits, withdrawals] = await Promise.all([
        getUserInvoices(undefined, symbol),
        getUserChecks(undefined, symbol),
        getUserDeposits(undefined, symbol),
        getUserWithdrawals(undefined, symbol),
      ])

      // ✅ Map transactions consistently
      const txs: TransactionUI[] = [
        ...(deposits ?? []).map((t) => mapTx(t, 'deposit', symbol, tokenId)),
        ...(withdrawals ?? []).map((t) => mapTx(t, 'withdrawal', symbol, tokenId)),
        ...(invoices ?? []).map((t) => mapTx(t, 'invoice', symbol, tokenId)),
        ...(checks ?? []).map((t) => mapTx(t, 'check', symbol, tokenId)),
      ]

      // ✅ Filter by tokenId and symbol to prevent mixing tokens
      const filtered = txs.filter((t) => {
        const matchesSymbol = !symbol || String(t.token).toLowerCase() === String(symbol).toLowerCase()
        const matchesTokenId = !t.tokenId || Number(t.tokenId) === Number(tokenId)
        return matchesSymbol && matchesTokenId
      })

      // ✅ Sort newest first
      filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

      // ✅ Fill missing tokenPrice
      const finalTxs = filtered.map((t) => ({
        ...t,
        tokenPrice: t.tokenPrice || tokenPrice,
      }))

      // ✅ Update cache and reactive list
      cache[tokenId] = { data: finalTxs, lastFetched: Date.now() }
      transactions.value = finalTxs

      return transactions.value
    } catch (err: any) {
      console.error('[useHistoryApi] fetchTokenTransactions failed:', err)
      error.value = err?.message || 'Failed to fetch token transactions'
      transactions.value = []
      return []
    } finally {
      isLoading.value = false
    }
  }


  function clearTransactions(tokenId?: number) {
    if (tokenId && cache[tokenId]) delete cache[tokenId]
    else Object.keys(cache).forEach((id) => delete cache[Number(id)])
    transactions.value = []
  }

  function invalidateCache(tokenId?: number) {
    if (tokenId && cache[tokenId]) cache[tokenId].lastFetched = 0
    else Object.keys(cache).forEach((id) => (cache[Number(id)].lastFetched = 0))
  }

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

  function getTransactionSign(tx: any, userId?: number) {
    const sender = tx.senderId ?? tx.creatorTelegramId ?? tx.fromUserId ?? undefined
    const receiver = tx.receiverId ?? tx.activatedByTelegramId ?? tx.toUserId ?? undefined

    if (userId !== undefined && userId !== null) {
      if (sender !== undefined && Number(sender) === Number(userId)) return '-'
      if (receiver !== undefined && Number(receiver) === Number(userId)) return '+'
    }

    // fallback logic
    if (tx.type === 'check') {
      return Number(tx.creatorTelegramId) === Number(userId) ? '-' : '+'
    }
    if (tx.type === 'invoice') {
      return Number(tx.creatorTelegramId) === Number(userId) ? '+' : '-'
    }

    return ''
  }

  function getTransactionColor(tx: any, userId?: number): string {
    const sender = tx.senderId ?? tx.creatorTelegramId ?? tx.fromUserId ?? undefined
    const receiver = tx.receiverId ?? tx.activatedByTelegramId ?? tx.toUserId ?? undefined

    if (userId !== undefined && userId !== null) {
      if (sender !== undefined && Number(sender) === Number(userId)) return 'text-red-500'
      if (receiver !== undefined && Number(receiver) === Number(userId)) return 'text-green-500'
    }

    // fallback for check/invoice
    if (tx.type === 'check')
      return Number(tx.creatorTelegramId) === Number(userId) ? 'text-white' : 'text-green-500'
    if (tx.type === 'invoice')
      return Number(tx.creatorTelegramId) === Number(userId) ? 'text-green-500' : 'text-white'

    return 'text-white'
  }

  function getStatusLabel(status: string, statusCheck: string): string {
    const s = normalizeStatus(status)
    const sc = normalizeStatus(statusCheck)
    const map: Record<string, string> = {
      pending: 'Pending',
      completed: 'Completed',
      failed: 'Failed',
      cancelled: 'Cancelled',
      activated: 'Activated',
      unknown: 'Unknown',
    }
    // Check statusCheck first, then status
    if (sc && map[sc]) return map[sc]
    if (s && map[s]) return map[s]
    return 'Unknown'
  }

  // Updated getStatusBgClass
  function getStatusBgClass(status: string, statusCheck: string): string {
    const s = normalizeStatus(status)
    const sc = normalizeStatus(statusCheck)
    const map: Record<string, string> = {
      pending: 'bg-yellow-600',
      completed: 'bg-blue-800',
      failed: 'bg-red-600',
      activated: 'bg-green-600',
      cancelled: 'bg-gray-600',
      unknown: 'bg-gray-700',
    }
    // Check statusCheck first for checks, then status
    if (sc && map[sc]) return map[sc]
    if (s && map[s]) return map[s]
    return 'bg-gray-600'
  }

  // Updated getStatusBadgeClass
  function getStatusBadgeClass(status: string, statusCheck: string): string {
    const s = normalizeStatus(status)
    const sc = normalizeStatus(statusCheck)
    const map: Record<string, string> = {
      pending: 'bg-yellow-500/20 text-yellow-500',
      failed: 'bg-red-500/20 text-red-500',
      cancelled: 'bg-gray-500/20 text-gray-500',
      activated: 'bg-green-500/20 text-green-500',
      completed: 'bg-blue-500/20 text-blue-500',
      unknown: 'bg-gray-500/20 text-gray-500',
    }
    // Check statusCheck first, then status
    if (sc && map[sc]) return map[sc]
    if (s && map[s]) return map[s]
    return 'bg-gray-500/20 text-gray-500'
  }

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
  const groupedTransactions = computed(() => groupByDate(transactions.value))

  return {
    isAuthenticated,
    getUserDeposits,
    getUserWithdrawals,
    getUserChecks,
    getUserInvoices,

    transactions,
    isLoading,
    error,
    hasTransactions,
    hasError,
    fetchTokenTransactions,
    clearTransactions,
    invalidateCache,

    formatDate,
    formatAmount,
    getTransactionLabel,
    getTransactionIcon,
    getTransactionSign,
    getTransactionColor,
    getStatusLabel,
    getStatusBgClass,
    getStatusBadgeClass,
    groupedTransactions,
    groupByDate,
  }
}
