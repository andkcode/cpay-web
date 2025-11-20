<template>
  <div class="flex flex-col items-center justify-center w-full mt-5">
    <!-- Header -->
    <section class="fixed flex-row flex top-6 z-100 max-w-[96%] w-full justify-between items-center">
      <div class="flex flex-row space-x-2 px-4 py-2 bg-[#1d1d1d] border-2 border-[#2c2c2c] rounded-full">
        <UButton 
          class="text-base duration-400 hover:text-blue-600 active:text-blue-800 cursor-pointer px-0 py-0 bg-transparent active:bg-transparent hover:bg-transparent font-semibold uppercase text-[#9b9b9b]" 
          to="/invoice/choose"
        >
          {{ $t('createInvoice') }}
        </UButton>
        <span class="text-[#9b9b9b]">|</span>
        <UButton 
          class="text-base duration-400 hover:text-blue-600 active:text-blue-800 cursor-pointer px-0 py-0 bg-transparent active:bg-transparent hover:bg-transparent font-semibold uppercase text-[#9b9b9b]" 
          to="/invoice/activate"
        >
          {{ $t('activateInvoice') }}
        </UButton>
      </div>

      <!-- Search & Filter Bar -->
      <div class="flex items-center border-2 w-[30rem] bg-[#1d1d1d] rounded-full border-[#2c2c2c] transition-all duration-200 focus-within:border-blue-600">
        <UIcon name="iconamoon:search-fill" class="mx-4 text-[1.5rem] text-[#9b9b9b]" />
        <input
          v-model="filterState.search"
          type="text"
          :placeholder="searchPlaceholder"
          @focus="isSearchFocused = true"
          @blur="isSearchFocused = false"
          class="w-full text-white py-2 outline-none bg-transparent"
        />
        
        <USlideover
          v-model:open="isFilterOpen"
          title="Filter Invoices"
          :close="{ color: 'neutral', variant: 'outline', class: 'rounded-full cursor-pointer' }"
        >
          <UButton
            icon="solar:filter-linear"
            class="cursor-pointer px-0 py-0 mx-4 text-[1.5rem] bg-transparent active:bg-transparent hover:bg-transparent text-[#9b9b9b]"
            @click="isFilterOpen = true"
          />
          
          <template #body>
            <div class="flex flex-col space-y-4">
              <!-- Status Filter -->
              <div class="flex flex-col space-y-2">
                <h1 class="text-white text-[1rem]">{{ $t('selectStatus') }}</h1>
                <USelect
                  v-model="filterState.statuses"
                  placeholder="Select status"
                  multiple
                  :items="statusOptions"
                  :value-key="'id'"
                  color="secondary"
                  variant="soft"
                  icon="i-lucide-search"
                  :ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
                >
                  <template #leading="{ modelValue, ui }">
                    <UChip
                      v-if="modelValue"
                      v-bind="modelValue.chip"
                      inset
                      standalone
                      :size="ui.itemLeadingChipSize()"
                      :class="ui.itemLeadingChip()"
                    />
                  </template>
                </USelect>
              </div>

              <!-- Creator Filter -->
              <div class="flex flex-col space-y-2">
                <h1 class="text-white text-[1rem]">{{ $t('creator') }}</h1>
                <div class="flex flex-row text-center items-center justify-start space-x-2">
                  <span class="text-[1rem] bg-blue-600 text-center rounded-[0.5rem] px-1.5 py-0.5">@</span>
                  <UInputMenu
                    v-model="filterState.creators"
                    placeholder="Creator"
                    multiple
                    :items="creatorOptions"
                    color="secondary"
                    variant="soft"
                    icon="i-lucide-search"
                    class="w-full"
                    :ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
                  />
                </div>
              </div>

              <!-- Activator Filter -->
              <div class="flex flex-col space-y-2">
                <h1 class="text-white text-[1rem]">{{ $t('activator') }}</h1>
                <div class="flex flex-row text-center items-center justify-start space-x-2">
                <span class="text-[1rem] bg-blue-600 text-center rounded-[0.5rem] px-1.5 py-0.5">@</span>
                <UInputMenu
                  v-model="filterState.activators"
                  placeholder="Activator"
                  multiple
                  :items="activatorOptions"
                  color="secondary"
                  variant="soft"
                  class="w-full"
                  icon="i-lucide-search"
                  :ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
                />
                  </div>
              </div>

              <!-- Token Filter -->
              <div class="flex flex-col space-y-2">
                <h1 class="text-white text-[1rem]">{{ $t('token') }}</h1>
                <UInputMenu
                  v-model="filterState.tokens"
                  placeholder="Token"
                  multiple
                  :items="tokenOptions"
                  color="secondary"
                  variant="soft"
                  icon="i-lucide-search"
                  :ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
                />
              </div>

              <!-- Date Range Filter -->
              <div class="flex flex-col space-y-2">
                <h1 class="text-white text-[1rem]">{{ $t('date') }}</h1>
                <UPopover>
                  <UButton color="neutral" variant="subtle" icon="i-lucide-calendar">
                    {{ formatDateRange(filterState.dateRange) }}
                  </UButton>
                  <template #content>
                    <UCalendar 
                      v-model="filterState.dateRange" 
                      class="p-2" 
                      :number-of-months="2" 
                      range 
                    />
                  </template>
                </UPopover>
              </div>

              <!-- Amount Range Filter -->
              <div class="flex flex-col space-y-2">
                <h1 class="text-white text-[1rem]">{{ $t('amountRange') }}</h1>
                <div class="flex flex-row space-x-2">
                  <UInputNumber
                    v-model="filterState.amountMin"
                    :min="0"
                    variant="soft"
                    placeholder="Min"
                    color="secondary"
                    :format-options="{
                      style: 'currency',
                      currency: 'USD',
                      currencyDisplay: 'code',
                      currencySign: 'accounting'
                    }"
                    :increment="{ color: 'secondary', variant: 'solid', size: 'xs' }"
                    :decrement="{ color: 'secondary', variant: 'solid', size: 'xs' }"
                  />
                  <UInputNumber
                    v-model="filterState.amountMax"
                    :min="filterState.amountMin || 0"
                    variant="soft"
                    placeholder="Max"
                    color="secondary"
                    :format-options="{
                      style: 'currency',
                      currency: 'USD',
                      currencyDisplay: 'code',
                      currencySign: 'accounting'
                    }"
                    :increment="{ color: 'secondary', variant: 'solid', size: 'xs' }"
                    :decrement="{ color: 'secondary', variant: 'solid', size: 'xs' }"
                  />
                </div>
              </div>

              <!-- Has Activator Filter -->
              <div class="flex flex-col space-y-2">
                <h1 class="text-white text-[1rem]">{{ $t('hasActivator') }}</h1>
                <UCheckboxGroup
                  v-model="filterState.hasActivator"
                  value-key="id"
                  variant="table"
                  indicator="hidden"
                  orientation="horizontal"
                  :items="activatorCheckboxOptions"
                  color="secondary"
                />
              </div>
            </div>
          </template>

          <template #footer>
            <div class="flex w-full flex-row justify-between items-center">
              <UButton 
                label="Clear" 
                class="cursor-pointer px-2 py-2 bg-red-600 hover:bg-red-700 active:bg-red-700 text-white" 
                @click="clearFilters"
              />
              <UButton 
                label="Apply" 
                class="cursor-pointer px-2 py-2 text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-700" 
                @click="applyFilters"
              />
            </div>
          </template>
        </USlideover>
      </div>
    </section>

    <!-- Title Section -->
    <section class="relative flex flex-row justify-center items-center w-full mb-6">
      <h2 class="text-base font-semibold justify-center text-center self-center flex px-0 py-0 uppercase text-[#9b9b9b]">
        {{ $t('myInvoices') }}
      </h2>
    </section>

    <!-- Main Content -->
    <section class="flex flex-col w-full">
      <!-- Loading State -->
      <div v-if="isLoading" class="flex flex-col items-center justify-center">
        <Spinner />
        <span class="text-[#9b9b9b] mt-2">{{ $t('loading') }}</span>
      </div>

      <!-- Error State -->
      <div v-else-if="hasError" class="text-red-500 text-center my-4">
        {{ errorMessage }}
      </div>

      <!-- Empty State -->
      <div v-else-if="displayedInvoices.length === 0" class="text-gray-500 text-center my-6">
        {{ hasActiveFilters ? $t('noMatchingInvoices') : $t('noTransactions') }}
      </div>

      <!-- Transactions List -->
      <TransactionLabel
        v-else
        :transactions="displayedInvoices"
        :userId="userId"
        :isClickable="true"
        :showHeader="false"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useHistoryStore } from '@/stores/useHistoryStore'
import { useAuthStore } from '@/stores/useAuthStore'
import { CalendarDate, getLocalTimeZone } from '@internationalized/date'
import type { SelectItem, CheckboxGroupItem, ChipProps } from '@nuxt/ui'
import type { TransactionUI } from '@/composables/useHistoryApi'
import Spinner from '@/components/Spinner.vue'
import TransactionLabel from '@/components/TransactionLabel.vue'

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface DateRange {
  start: CalendarDate | null
  end: CalendarDate | null
}

interface FilterState {
  search: string
  statuses: string[]
  creators: string[]
  activators: string[]
  tokens: string[]
  dateRange: DateRange
  amountMin: number | null
  amountMax: number | null
  hasActivator: string[]
}

interface FilterOptions {
  statuses: Set<string>
  creators: Set<string>
  activators: Set<string>
  tokens: Set<string>
}

// ============================================================================
// STORES & COMPOSABLES
// ============================================================================

const historyStore = useHistoryStore()
const authStore = useAuthStore()

const { isLoading, hasError, transactions, historyError } = storeToRefs(historyStore)

// ============================================================================
// STATE MANAGEMENT
// ============================================================================

const isSearchFocused = ref(false)
const isFilterOpen = ref(false)

// Single source of truth for filter state
const filterState = reactive<FilterState>({
  search: '',
  statuses: [],
  creators: [],
  activators: [],
  tokens: [],
  dateRange: { start: null, end: null },
  amountMin: null,
  amountMax: null,
  hasActivator: []
})

// ============================================================================
// COMPUTED PROPERTIES - DATA EXTRACTION
// ============================================================================

/**
 * Extract only invoice transactions from all transactions
 */
const invoiceTransactions = computed<TransactionUI[]>(() => {
  return transactions.value.filter((tx) => 
    tx.type?.toLowerCase() === 'invoice'
  )
})

/**
 * Extract unique filter options from invoice data
 */
const filterOptions = computed<FilterOptions>(() => {
  const options: FilterOptions = {
    statuses: new Set(),
    creators: new Set(),
    activators: new Set(),
    tokens: new Set()
  }

  invoiceTransactions.value.forEach((invoice) => {
    // Status
    if (invoice.statusInvoice) {
      options.statuses.add(normalizeStatus(invoice.statusInvoice))
    }

    // Creator
    if (invoice.creatorTelegramUsername) {
      options.creators.add(invoice.creatorTelegramUsername)
    }

    // Activator
    if (invoice.activatedByUsername) {
      options.activators.add(invoice.activatedByUsername)
    }

    // Token
    if (invoice.token) {
      options.tokens.add(invoice.token.toUpperCase())
    }
  })

  return options
})

// ============================================================================
// COMPUTED PROPERTIES - UI OPTIONS
// ============================================================================

const statusOptions = computed<SelectItem[]>(() => [
  {
    label: 'Pending',
    value: 'pending',
    id: 'pending',
    chip: { color: 'warning' }
  },
  {
    label: 'Paid',
    value: 'paid',
    id: 'paid',
    chip: { color: 'success' }
  },
  {
    label: 'Cancelled',
    value: 'cancelled',
    id: 'cancelled',
    chip: { color: 'error' }
  }
])

const creatorOptions = computed(() => 
  Array.from(filterOptions.value.creators).map(creator => ({
    label: `@${creator}`,
    value: creator
  }))
)

const activatorOptions = computed(() => 
  Array.from(filterOptions.value.activators).map(activator => ({
    label: `@${activator}`,
    value: activator
  }))
)

const tokenOptions = computed(() => 
  Array.from(filterOptions.value.tokens).map(token => ({
    label: token,
    value: token
  }))
)

const activatorCheckboxOptions: CheckboxGroupItem[] = [
  { label: 'Yes', id: 'yes' },
  { label: 'No', id: 'no' }
]

const searchPlaceholder = computed(() => 
  isSearchFocused.value ? '' : $t('searchInvoice')
)

const userId = computed(() => authStore.user?.id || 0)

const errorMessage = computed(() => historyError.value || $t('unknownError'))

const hasActiveFilters = computed(() => {
  return (
    filterState.search.trim() !== '' ||
    filterState.statuses.length > 0 ||
    filterState.creators.length > 0 ||
    filterState.activators.length > 0 ||
    filterState.tokens.length > 0 ||
    filterState.dateRange.start !== null ||
    filterState.dateRange.end !== null ||
    filterState.amountMin !== null ||
    filterState.amountMax !== null ||
    filterState.hasActivator.length > 0
  )
})

// ============================================================================
// COMPUTED PROPERTIES - FILTERING LOGIC
// ============================================================================

/**
 * Apply all filters to invoice transactions
 */
const displayedInvoices = computed<TransactionUI[]>(() => {
  let filtered = [...invoiceTransactions.value]

  // Search filter (by publicId)
  filtered = applySearchFilter(filtered, filterState.search)

  // Status filter
  filtered = applyStatusFilter(filtered, filterState.statuses)

  // Creator filter
  filtered = applyCreatorFilter(filtered, filterState.creators)

  // Activator filter
  filtered = applyActivatorFilter(filtered, filterState.activators)

  // Token filter
  filtered = applyTokenFilter(filtered, filterState.tokens)

  // Date range filter
  filtered = applyDateRangeFilter(filtered, filterState.dateRange)

  // Amount range filter
  filtered = applyAmountRangeFilter(filtered, filterState.amountMin, filterState.amountMax)

  // Has activator filter
  filtered = applyHasActivatorFilter(filtered, filterState.hasActivator)

  // Sort by date (newest first)
  return sortByDate(filtered)
})

// ============================================================================
// PURE UTILITY FUNCTIONS
// ============================================================================

/**
 * Normalize status string for consistent comparison
 */
function normalizeStatus(status: string): string {
  return status.trim().toLowerCase()
}

/**
 * Convert CalendarDate to JavaScript Date
 */
function calendarDateToDate(calendarDate: CalendarDate): Date {
  return calendarDate.toDate(getLocalTimeZone())
}

/**
 * Check if a date falls within a range (inclusive)
 */
function isDateInRange(date: Date, start: Date | null, end: Date | null): boolean {
  if (!start && !end) return true
  if (start && date < start) return false
  if (end && date > end) return false
  return true
}

/**
 * Check if an amount falls within a range (inclusive)
 */
function isAmountInRange(amount: number, min: number | null, max: number | null): boolean {
  if (min !== null && amount < min) return false
  if (max !== null && amount > max) return false
  return true
}

/**
 * Format date range for display
 */
function formatDateRange(dateRange: DateRange): string {
  if (!dateRange.start && !dateRange.end) {
    return $t('pickADate')
  }

  if (dateRange.start && !dateRange.end) {
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(
      calendarDateToDate(dateRange.start)
    )
  }

  if (dateRange.start && dateRange.end) {
    const startFormatted = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(
      calendarDateToDate(dateRange.start)
    )
    const endFormatted = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(
      calendarDateToDate(dateRange.end)
    )
    return `${startFormatted} - ${endFormatted}`
  }

  return $t('pickADate')
}

/**
 * Sort transactions by date (newest first)
 */
function sortByDate(invoices: TransactionUI[]): TransactionUI[] {
  return invoices.sort((a, b) => {
    const dateA = new Date(a.date).getTime()
    const dateB = new Date(b.date).getTime()
    return dateB - dateA
  })
}

// ============================================================================
// FILTER FUNCTIONS (PURE)
// ============================================================================

function applySearchFilter(invoices: TransactionUI[], search: string): TransactionUI[] {
  const term = search.trim().toLowerCase()
  if (!term) return invoices

  return invoices.filter(invoice => 
    invoice.publicId?.toLowerCase().includes(term)
  )
}

function applyStatusFilter(invoices: TransactionUI[], statuses: string[]): TransactionUI[] {
  if (statuses.length === 0) return invoices

  const normalizedStatuses = statuses.map(s => normalizeStatus(s))
  return invoices.filter(invoice => 
    normalizedStatuses.includes(normalizeStatus(invoice.statusInvoice || ''))
  )
}

function applyCreatorFilter(invoices: TransactionUI[], creators: string[]): TransactionUI[] {
  if (creators.length === 0) return invoices

  return invoices.filter(invoice => 
    creators.includes(invoice.creatorTelegramUsername || '')
  )
}

function applyActivatorFilter(invoices: TransactionUI[], activators: string[]): TransactionUI[] {
  if (activators.length === 0) return invoices

  return invoices.filter(invoice => 
    activators.includes(invoice.activatedByUsername || '')
  )
}

console.log(invoiceTransactions.value)

function applyTokenFilter(invoices: TransactionUI[], tokens: string[]): TransactionUI[] {
  if (tokens.length === 0) return invoices

  const normalizedTokens = tokens.map(t => t.toUpperCase())
  return invoices.filter(invoice => 
    normalizedTokens.includes(invoice.token?.toUpperCase() || '')
  )
}

function applyDateRangeFilter(invoices: TransactionUI[], dateRange: DateRange): TransactionUI[] {
  if (!dateRange.start && !dateRange.end) return invoices

  const startDate = dateRange.start ? calendarDateToDate(dateRange.start) : null
  const endDate = dateRange.end ? calendarDateToDate(dateRange.end) : null

  // Set time to start/end of day for accurate comparison
  if (startDate) startDate.setHours(0, 0, 0, 0)
  if (endDate) endDate.setHours(23, 59, 59, 999)

  return invoices.filter(invoice => {
    const invoiceDate = new Date(invoice.date)
    return isDateInRange(invoiceDate, startDate, endDate)
  })
}

function applyAmountRangeFilter(
  invoices: TransactionUI[], 
  amountMin: number | null, 
  amountMax: number | null
): TransactionUI[] {
  if (amountMin === null && amountMax === null) return invoices

  return invoices.filter(invoice => 
    isAmountInRange(invoice.amount, amountMin, amountMax)
  )
}

function applyHasActivatorFilter(invoices: TransactionUI[], hasActivator: string[]): TransactionUI[] {
  if (hasActivator.length === 0) return invoices

  const includeYes = hasActivator.includes('yes')
  const includeNo = hasActivator.includes('no')

  // If both are selected, show all
  if (includeYes && includeNo) return invoices

  return invoices.filter(invoice => {
    const hasActivatorValue = !!(invoice.activatedByUsername?.trim())
    return (includeYes && hasActivatorValue) || (includeNo && !hasActivatorValue)
  })
}

// ============================================================================
// ACTIONS
// ============================================================================

function clearFilters(): void {
  filterState.search = ''
  filterState.statuses = []
  filterState.creators = []
  filterState.activators = []
  filterState.tokens = []
  filterState.dateRange = { start: null, end: null }
  filterState.amountMin = null
  filterState.amountMax = null
  filterState.hasActivator = []
}

function applyFilters(): void {
  isFilterOpen.value = false
}

// ============================================================================
// LIFECYCLE HOOKS
// ============================================================================

onMounted(async () => {
  await historyStore.refreshHistory()
  await historyStore.convertHistoryToTransactions()
})

// ============================================================================
// WATCHERS (OPTIONAL - FOR DEBUGGING)
// ============================================================================

if (import.meta.env.DEV) {
  watch(
    () => displayedInvoices.value.length,
    (newLength) => {
      console.log('[InvoiceFilter] Displayed invoices count:', newLength)
    }
  )
}
</script>

<style scoped>
/* Custom scrollbar for slideover content */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-thumb {
  background: #444;
  border-radius: 4px;
}

::-webkit-scrollbar-track {
  background: #1d1d1d;
}
</style>