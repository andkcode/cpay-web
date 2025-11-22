<template>
  <div class="flex flex-col items-center justify-center w-full mt-16">
    <!-- Header -->
    <section class="fixed flex-row flex header-frosted top-0 h-20 px-12 z-100 header-extreme max-w-[100%] w-full justify-between items-center">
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

      <!-- Title Section -->
      <h2 class="text-base font-semibold justify-center text-center self-center flex px-0 py-0 uppercase text-[#9b9b9b]">
        {{ $t('myInvoices') }}
      </h2>

      <div class="flex flex-row items-center space-x-4">
        <!-- Sort Menu -->
        <UPopover :ui="{ content: 'w-64' }">
          <UButton 
            class="bg-transparent hover:bg-transparent active:bg-transparent text-[#9b9b9b] cursor-pointer px-0 py-0"
          >
            <UIcon name="flowbite:sort-outline" class="text-[1.7rem] hover:text-blue-600 duration-200" />
          </UButton>
          
          <template #content>
            <div class="p-3 bg-[#1d1d1d] border border-[#2c2c2c] rounded-lg">
              <h3 class="text-white font-semibold mb-3 text-sm uppercase">Sort By</h3>
              
              <div class="flex flex-col space-y-1">
                <button
                  v-for="option in sortOptions"
                  :key="option.value"
                  @click="setSortOption(option.value)"
                  class="flex items-center justify-between px-3 py-2 rounded-md transition-colors duration-200 hover:bg-[#2c2c2c] group"
                  :class="{ 'bg-[#2c2c2c]': currentSort === option.value }"
                >
                  <div class="flex items-center space-x-2">
                    <UIcon 
                      :name="option.icon" 
                      class="text-lg"
                      :class="currentSort === option.value ? 'text-blue-500' : 'text-[#9b9b9b] group-hover:text-blue-400'"
                    />
                    <span 
                      class="text-sm"
                      :class="currentSort === option.value ? 'text-white font-medium' : 'text-[#9b9b9b] group-hover:text-white'"
                    >
                      {{ option.label }}
                    </span>
                  </div>
                  
                  <UIcon
                    v-if="currentSort === option.value"
                    name="heroicons:check-20-solid"
                    class="text-blue-500"
                  />
                </button>
              </div>

              <div class="mt-3 pt-3 border-t border-[#2c2c2c]">
                <button
                  @click="toggleSortDirection"
                  class="flex items-center justify-between w-full px-3 py-2 rounded-md transition-colors duration-200 hover:bg-[#2c2c2c]"
                >
                  <div class="flex items-center space-x-2">
                    <UIcon 
                      :name="sortDirection === 'asc' ? 'heroicons:arrow-up-20-solid' : 'heroicons:arrow-down-20-solid'" 
                      class="text-lg text-[#9b9b9b]"
                    />
                    <span class="text-sm text-[#9b9b9b]">
                      {{ sortDirection === 'asc' ? 'Ascending' : 'Descending' }}
                    </span>
                  </div>
                  
                  <UIcon
                    name="heroicons:arrow-path-20-solid"
                    class="text-[#9b9b9b]"
                  />
                </button>
              </div>
            </div>
          </template>
        </UPopover>

        <!-- Search & Filter Bar -->
        <div class="flex items-center border-2 w-[30rem] bg-[#1d1d1d] rounded-full border-[#2c2c2c] transition-all duration-200 focus-within:border-blue-600">
          <UIcon name="iconamoon:search-fill" class="mx-4 text-[1.5rem] text-[#9b9b9b]" />
          <input
            v-model="appliedFilters.search"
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
            <UChip :color="hasActiveFilters ? 'primary' : 'error'" size="sm">
              <UButton
                icon="heroicons-outline:filter"
                class="cursor-pointer primary flex self-center z-100 justify-self-center px-0 py-0 pr-4 bg-transparent active:bg-transparent hover:bg-transparent text-[#9b9b9b]"
                @click="openFilterPanel"
              />
            </UChip>
            
            <template #body>
              <div class="flex flex-col space-y-4">
                <!-- Status Filter -->
                <div class="flex flex-col space-y-2">
                  <h1 class="text-white text-[1rem]">{{ $t('selectStatus') }}</h1>
                  <USelect
                    v-model="tempFilters.statuses"
                    placeholder="Select status"
                    multiple
                    :items="statusOptions"
                    :value-key="'id'"
                    color="secondary"
                    variant="soft"
                    class="text-[1rem] w-full"
                    icon="i-lucide-search"
                    :ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
                  />
                </div>

                <!-- Creator Filter -->
                <div class="flex flex-col space-y-2">
                  <h1 class="text-white text-[1rem]">{{ $t('creator') }}</h1>
                  <div class="flex flex-row text-center items-center justify-start space-x-2">
                    <UInputMenu
                      v-model="tempFilters.creators"
                      placeholder="Creator"
                      multiple
                      value-key="value"
                      :items="creatorOptions"
                      color="secondary"
                      variant="soft"
                      icon="basil:user-outline"
                      class="w-full text-[1rem]"
                      :ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
                    />
                  </div>
                </div>

                <!-- Activator Filter -->
                <div class="flex flex-col space-y-2">
                  <h1 class="text-white text-[1rem]">{{ $t('activator') }}</h1>
                  <div class="flex flex-row text-center items-center justify-start space-x-2">
                    <UInputMenu
                      v-model="tempFilters.activators"
                      placeholder="Activator"
                      multiple
                      value-key="value"
                      :items="activatorOptions"
                      color="secondary"
                      variant="soft"
                      class="text-[1rem] w-full"
                      icon="material-symbols:check-rounded"
                      :ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
                    />
                  </div>
                </div>

                <!-- Token Filter -->
                <div class="flex flex-col space-y-2">
                  <h1 class="text-white text-[1rem]">{{ $t('token') }}</h1>
                  <UInputMenu
                    v-model="tempFilters.tokens"
                    placeholder="Token"
                    multiple
                    value-key="value"
                    :items="tokenOptions"
                    color="secondary"
                    variant="soft"
                    icon="tabler:coin"
                    class="text-[1rem] w-full"
                    :ui="{ trailingIcon: 'group-data-[state=open]:rotate-180 transition-transform duration-200' }"
                  />
                </div>

                <!-- Date Range Filter -->
                <div class="flex flex-col space-y-2">
                  <h1 class="text-white text-[1rem]">{{ $t('date') }}</h1>
                  <div class="flex flex-row space-x-2">
                    <UPopover class="flex-1">
                      <UButton variant="soft" color="secondary" class="w-full text-[1rem] text-[#5c7089] bg-[#152034]" icon="i-lucide-calendar">
                        {{ formatDateRange(tempFilters.dateRange) }}
                      </UButton>
                      <template #content>
                        <UCalendar 
                          v-model="tempFilters.dateRange" 
                          class="p-2" 
                          :number-of-months="2" 
                          range 
                        />
                      </template>
                    </UPopover>
                    <UButton v-if="tempFilters.dateRange.end !== null" icon="proicons:cancel" class="py-1 px-1.5 cursor-pointer text-[1.5rem] bg-blue-600 rounded-sm active:bg-blue-800 hover:bg-blue-600 text-white" @click="clearDateRange"/>
                  </div>
                </div>

                <!-- Amount Range Filter -->
                <div class="flex flex-col space-y-2">
                  <h1 class="text-white text-[1rem]">{{ $t('amountRange') }}</h1>
                  <div class="flex flex-row space-x-2">
                    <UInputNumber
                      v-model="tempFilters.amountMin"
                      :min="0"
                      :step="0.1"
                      :default-value="0.10"
                      variant="soft"
                      placeholder="Min"
                      color="secondary"
                      :format-options="{
                        style: 'currency',
                        currency: 'USD',
                        currencyDisplay: 'code',
                        currencySign: 'accounting',
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      }"
                      :increment="{ color: 'secondary', variant: 'solid', size: 'xs' }"
                      :decrement="{ color: 'secondary', variant: 'solid', size: 'xs' }"
                    />
                    <UButton icon="proicons:cancel" class="py-1 px-1.5 cursor-pointer text-[1.5rem] bg-blue-600 rounded-sm active:bg-blue-800 hover:bg-blue-600 text-white" @click="clearAmountRange"/>
                    <UInputNumber
                      v-model="tempFilters.amountMax"
                      :min="tempFilters.amountMin || 0"
                      variant="soft"
                      :default-value="0.00"
                      :step="0.1"
                      placeholder="Max"
                      color="secondary"
                      :format-options="{
                        style: 'currency',
                        currency: 'USD',
                        currencyDisplay: 'code',
                        currencySign: 'accounting',
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      }"
                      :increment="{ color: 'secondary', variant: 'solid', size: 'xs' }"
                      :decrement="{ color: 'secondary', variant: 'solid', size: 'xs' }"
                    />
                  </div>
                </div>

                <!-- Has Activator Filter -->
                <div class="flex flex-col space-y-2 w-full">
                  <h1 class="text-white text-[1rem]">{{ $t('hasActivator') }}</h1>
                  <UCheckboxGroup
                    v-model="tempFilters.hasActivator"
                    value-key="id"
                    variant="table"
                    indicator="hidden"
                    orientation="horizontal"
                    :items="activatorCheckboxOptions"
                    color="secondary"
                    :ui="{
                      container: 'flex w-full items-center justify-center',
                      item: 'flex text-start h-[2.5rem] justify-center self-center w-full cursor-pointer',
                      label: 'top-[7px] absolute',
                    }"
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
      </div>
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
import { computed, reactive, ref, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useHistoryStore } from '@/stores/useHistoryStore'
import { useAuthStore } from '@/stores/useAuthStore'
import { CalendarDate, getLocalTimeZone } from '@internationalized/date'
import type { SelectItem, CheckboxGroupItem } from '@nuxt/ui'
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

type SortOption = 'date' | 'amount' | 'status' | 'creator' | 'token'
type SortDirection = 'asc' | 'desc'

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
const currentSort = ref<SortOption>('date')
const sortDirection = ref<SortDirection>('desc')

const sortOptions = [
  { label: 'Date', value: 'date' as SortOption, icon: 'heroicons:calendar-20-solid' },
  { label: 'Amount', value: 'amount' as SortOption, icon: 'heroicons:currency-dollar-20-solid' },
  { label: 'Status', value: 'status' as SortOption, icon: 'heroicons:check-circle-20-solid' },
  { label: 'Creator', value: 'creator' as SortOption, icon: 'heroicons:user-20-solid' },
  { label: 'Token', value: 'token' as SortOption, icon: 'heroicons:cube-20-solid' }
]

// Temporary filters (edited in the slideover, not applied yet)
const tempFilters = reactive<FilterState>({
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

// Applied filters (actually used for filtering the invoices)
const appliedFilters = reactive<FilterState>({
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

const invoiceTransactions = computed<TransactionUI[]>(() => {
  return transactions.value.filter((tx) => 
    tx.type?.toLowerCase() === 'invoice'
  )
})

const filterOptions = computed<FilterOptions>(() => {
  const options: FilterOptions = {
    statuses: new Set(),
    creators: new Set(),
    activators: new Set(),
    tokens: new Set()
  }

  invoiceTransactions.value.forEach((invoice) => {
    if (invoice.statusInvoice) {
      options.statuses.add(normalizeStatus(invoice.statusInvoice))
    }

    if (invoice.creatorTelegramUsername) {
      options.creators.add(invoice.creatorTelegramUsername)
    }

    if (invoice.activatedByUsername) {
      options.activators.add(invoice.activatedByUsername)
    }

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
    appliedFilters.search.trim() !== '' ||
    appliedFilters.statuses.length > 0 ||
    appliedFilters.creators.length > 0 ||
    appliedFilters.activators.length > 0 ||
    appliedFilters.tokens.length > 0 ||
    appliedFilters.dateRange.start !== null ||
    appliedFilters.dateRange.end !== null ||
    appliedFilters.amountMin !== null ||
    appliedFilters.amountMax !== null ||
    appliedFilters.hasActivator.length > 0
  )
})

// ============================================================================
// COMPUTED PROPERTIES - FILTERING & SORTING LOGIC
// ============================================================================

const displayedInvoices = computed<TransactionUI[]>(() => {
  let filtered = [...invoiceTransactions.value]

  // Apply filters
  filtered = applySearchFilter(filtered, appliedFilters.search)
  filtered = applyStatusFilter(filtered, appliedFilters.statuses)
  filtered = applyCreatorFilter(filtered, appliedFilters.creators)
  filtered = applyActivatorFilter(filtered, appliedFilters.activators)
  filtered = applyTokenFilter(filtered, appliedFilters.tokens)
  filtered = applyDateRangeFilter(filtered, appliedFilters.dateRange)
  filtered = applyAmountRangeFilter(filtered, appliedFilters.amountMin, appliedFilters.amountMax)
  filtered = applyHasActivatorFilter(filtered, appliedFilters.hasActivator)

  // Apply sorting
  return sortInvoices(filtered, currentSort.value, sortDirection.value)
})

// ============================================================================
// PURE UTILITY FUNCTIONS
// ============================================================================

function normalizeStatus(status: string): string {
  return status.trim().toLowerCase()
}

function calendarDateToDate(calendarDate: CalendarDate): Date {
  return calendarDate.toDate(getLocalTimeZone())
}

function isDateInRange(date: Date, start: Date | null, end: Date | null): boolean {
  if (!start && !end) return true
  if (start && date < start) return false
  if (end && date > end) return false
  return true
}

function isAmountInRange(amount: number, min: number | null, max: number | null): boolean {
  if (min !== null && amount < min) return false
  if (max !== null && amount > max) return false
  return true
}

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

function clearDateRange(): void {
  tempFilters.dateRange = { start: null, end: null }
}

function clearAmountRange(): void {
  tempFilters.amountMin = null
  tempFilters.amountMax = null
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

  const normalizedCreators = creators.map(c => c.toLowerCase().trim())
  return invoices.filter(invoice => 
    normalizedCreators.includes((invoice.creatorTelegramUsername || '').toLowerCase().trim())
  )
}

function applyActivatorFilter(invoices: TransactionUI[], activators: string[]): TransactionUI[] {
  if (activators.length === 0) return invoices

  const normalizedActivators = activators.map(a => a.toLowerCase().trim())
  return invoices.filter(invoice => 
    normalizedActivators.includes((invoice.activatedByUsername || '').toLowerCase().trim())
  )
}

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

  if (includeYes && includeNo) return invoices

  return invoices.filter(invoice => {
    const hasActivatorValue = !!(invoice.activatedByTelegramId)
    return (includeYes && hasActivatorValue) || (includeNo && !hasActivatorValue)
  })
}

// ============================================================================
// SORT FUNCTIONS
// ============================================================================

function sortInvoices(
  invoices: TransactionUI[], 
  sortBy: SortOption, 
  direction: SortDirection
): TransactionUI[] {
  const sorted = [...invoices]
  const multiplier = direction === 'asc' ? 1 : -1

  sorted.sort((a, b) => {
    let comparison = 0

    switch (sortBy) {
      case 'date':
        comparison = new Date(a.date).getTime() - new Date(b.date).getTime()
        break

      case 'amount':
        comparison = a.amount - b.amount
        break

      case 'status': {
        const statusOrder = { 'paid': 1, 'pending': 2, 'cancelled': 3 }
        const statusA = normalizeStatus(a.statusInvoice || '')
        const statusB = normalizeStatus(b.statusInvoice || '')
        comparison = (statusOrder[statusA] || 999) - (statusOrder[statusB] || 999)
        break
      }

      case 'creator': {
        const creatorA = (a.creatorTelegramUsername || '').toLowerCase()
        const creatorB = (b.creatorTelegramUsername || '').toLowerCase()
        comparison = creatorA.localeCompare(creatorB)
        break
      }

      case 'token': {
        const tokenA = (a.token || '').toUpperCase()
        const tokenB = (b.token || '').toUpperCase()
        comparison = tokenA.localeCompare(tokenB)
        break
      }

      default:
        comparison = 0
    }

    return comparison * multiplier
  })

  return sorted
}

// ============================================================================
// SORT ACTIONS
// ============================================================================

function setSortOption(option: SortOption): void {
  currentSort.value = option
}

function toggleSortDirection(): void {
  sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
}

// ============================================================================
// FILTER ACTIONS
// ============================================================================

function openFilterPanel(): void {
  // Copy current applied filters to temporary filters when opening the panel
  tempFilters.statuses = [...appliedFilters.statuses]
  tempFilters.creators = [...appliedFilters.creators]
  tempFilters.activators = [...appliedFilters.activators]
  tempFilters.tokens = [...appliedFilters.tokens]
  tempFilters.dateRange = { ...appliedFilters.dateRange }
  tempFilters.amountMin = appliedFilters.amountMin
  tempFilters.amountMax = appliedFilters.amountMax
  tempFilters.hasActivator = [...appliedFilters.hasActivator]
  
  isFilterOpen.value = true
}

function clearFilters(): void {
  // Clear temporary filters
  tempFilters.statuses = []
  tempFilters.creators = []
  tempFilters.activators = []
  tempFilters.tokens = []
  tempFilters.dateRange = { start: null, end: null }
  tempFilters.amountMin = null
  tempFilters.amountMax = null
  tempFilters.hasActivator = []
}

function applyFilters(): void {
  // Copy temporary filters to applied filters
  appliedFilters.statuses = [...tempFilters.statuses]
  appliedFilters.creators = [...tempFilters.creators]
  appliedFilters.activators = [...tempFilters.activators]
  appliedFilters.tokens = [...tempFilters.tokens]
  appliedFilters.dateRange = { ...tempFilters.dateRange }
  appliedFilters.amountMin = tempFilters.amountMin
  appliedFilters.amountMax = tempFilters.amountMax
  appliedFilters.hasActivator = [...tempFilters.hasActivator]
  
  // Close the filter panel
  isFilterOpen.value = false
}

// ============================================================================
// LIFECYCLE HOOKS
// ============================================================================

onMounted(async () => {
  await historyStore.refreshHistory()
  await historyStore.convertHistoryToTransactions()
})

</script>

<style scoped>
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

.header-frosted {
  backdrop-filter: blur(20px) contrast(1.0) saturate(40%);
  -webkit-backdrop-filter: blur(20px) contrast(1.0) saturate(40%);
  background: linear-gradient(
    to bottom,
    rgba(29, 29, 29, 0.4),
    rgba(29, 29, 29, 0.2)
  );
}
</style>