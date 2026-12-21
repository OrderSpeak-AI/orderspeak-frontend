<script setup lang="ts">
import { ORDER_STATUS_OPTIONS, type OrderStatus } from '~/constants/orderStatus'
import type { OrderListParams } from '~/types/order'

const { t } = useI18n()
const PAGE_SIZE = 20
const SEARCH_DEBOUNCE_MS = 300
const SKELETON_ROW_COUNT = 8

const route = useRoute()
const router = useRouter()

function readQueryString(key: string): string | undefined {
  const value = route.query[key]
  return typeof value === 'string' && value ? value : undefined
}

const statusFilter = computed(() => readQueryString('status') as OrderStatus | undefined)
const searchFilter = computed(() => readQueryString('search'))
const customerFilter = computed(() => readQueryString('customer'))
const currentPage = computed(() => Math.max(1, Number(readQueryString('page') ?? 1) || 1))

// Filters live in the URL so a refresh, a shared link or the back button keeps them.
const listParams = computed<OrderListParams>(() => ({
  status: statusFilter.value,
  search: searchFilter.value,
  customerId: customerFilter.value,
  page: currentPage.value,
  pageSize: PAGE_SIZE,
}))

const { data, status, error, refresh } = useOrders(listParams)

const orders = computed(() => data.value?.items ?? [])
const totalOrders = computed(() => data.value?.total ?? 0)
const isLoading = computed(() => status.value === 'pending')
const hasActiveFilters = computed(() => Boolean(statusFilter.value || searchFilter.value || customerFilter.value))
const customerFilterName = computed(() => orders.value[0]?.customerName ?? t('orders.selectedRetailer'))

function updateQuery(changes: Record<string, string | undefined>) {
  // Any filter change returns to the first page.
  const merged = { ...route.query, ...('page' in changes ? {} : { page: undefined }), ...changes }
  const nextQuery = Object.fromEntries(Object.entries(merged).filter(([, value]) => value !== undefined))
  void router.replace({ query: nextQuery })
}

const searchInput = ref(searchFilter.value ?? '')
let searchTimer: ReturnType<typeof setTimeout> | undefined

watch(searchInput, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => updateQuery({ search: value.trim() || undefined }), SEARCH_DEBOUNCE_MS)
})
watch(searchFilter, (value) => {
  if ((value ?? '') !== searchInput.value.trim()) searchInput.value = value ?? ''
})
onBeforeUnmount(() => clearTimeout(searchTimer))

const statusOptions = computed(() => [{ label: t('inbox.filter.all'), value: undefined }, ...ORDER_STATUS_OPTIONS])

function selectStatus(value: OrderStatus | undefined) {
  updateQuery({ status: value })
}

function changePage(page: number) {
  updateQuery({ page: page > 1 ? String(page) : undefined })
}

function clearFilters() {
  searchInput.value = ''
  void router.replace({ query: {} })
}

const resultMeta = computed(() => {
  if (!data.value) return undefined
  const { page, pageSize, total, items } = data.value
  if (total === 0) return '0 orders'
  const firstIndex = (page - 1) * pageSize + 1
  const lastIndex = firstIndex + items.length - 1
  return translate('common.range', { start: formatNumber(firstIndex), end: formatNumber(lastIndex), total: formatNumber(total) })
})
</script>

<template>
  <AppPage :title="$t('nav.orders.label')">
    <template #actions>
      <UButton
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-refresh-cw"
        :label="$t('common.refresh')"
        class="hidden sm:inline-flex"
        :loading="isLoading"
        @click="refresh()"
      />
    </template>

    <div
      class="mb-3 flex flex-col gap-2.5 md:flex-row md:items-center"
      data-tour="orders-filters"
    >
      <UInput
        v-model="searchInput"
        icon="i-lucide-search"
        :placeholder="$t('orders.searchPlaceholder')"
        :aria-label="$t('orders.searchLabel')"
        class="w-full md:w-72"
      />
      <div
        role="group"
        :aria-label="$t('orders.filterByStatus')"
        class="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0"
      >
        <button
          v-for="option in statusOptions"
          :key="option.value ?? 'all'"
          type="button"
          class="flex h-8 shrink-0 items-center rounded-md border px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          :class="statusFilter === option.value
            ? 'border-petrol-200 bg-petrol-50 text-petrol-600'
            : 'border-transparent text-muted hover:bg-default hover:text-highlighted'"
          :aria-pressed="statusFilter === option.value"
          @click="selectStatus(option.value)"
        >
          {{ option.label }}
        </button>
      </div>
    </div>

    <div
      v-if="customerFilter"
      class="mb-3 flex items-center gap-2 text-sm"
    >
      <span class="text-muted">{{ $t('orders.retailerFilter') }}</span>
      <span class="inline-flex items-center gap-1 rounded-md border border-default bg-default py-0.5 ps-2 pe-1 text-highlighted">
        {{ customerFilterName }}
        <UButton
          icon="i-lucide-x"
          size="xs"
          color="neutral"
          variant="ghost"
          :aria-label="$t('orders.removeRetailerFilter')"
          @click="updateQuery({ customer: undefined })"
        />
      </span>
    </div>

    <SectionPanel
      data-tour="orders-list"
      :title="$t('orders.all')"
      :meta="resultMeta"
      is-flush
    >
      <ErrorState
        v-if="error && !data"
        :message="error.message"
        :is-retrying="isLoading"
        @retry="refresh()"
      />

      <ul
        v-else-if="!data"
        aria-busy="true"
        class="divide-y divide-(--ui-border-muted)"
      >
        <li
          v-for="index in SKELETON_ROW_COUNT"
          :key="index"
          class="flex items-center gap-6 px-4 py-3"
        >
          <USkeleton class="h-3.5 w-16" />
          <USkeleton class="h-3.5 w-36" />
          <USkeleton class="hidden h-4 w-24 sm:block" />
          <USkeleton class="ms-auto h-3.5 w-16" />
        </li>
      </ul>

      <EmptyState
        v-else-if="orders.length === 0"
        :title="hasActiveFilters ? $t('orders.noMatches') : $t('orders.noneYet')"
        :description="hasActiveFilters ? $t('orders.noMatchesHint') : $t('orders.noneYetHint')"
      >
        <template
          v-if="hasActiveFilters"
          #actions
        >
          <UButton
            size="sm"
            color="neutral"
            variant="outline"
            :label="$t('common.clearFilters')"
            @click="clearFilters"
          />
        </template>
      </EmptyState>

      <div
        v-else
        class="transition-opacity"
        :class="isLoading && 'opacity-60'"
        :aria-busy="isLoading"
      >
        <OrdersTable :orders="orders" />
      </div>
    </SectionPanel>

    <div
      v-if="totalOrders > PAGE_SIZE"
      class="mt-3 flex justify-center md:justify-end"
    >
      <UPagination
        :page="currentPage"
        :total="totalOrders"
        :items-per-page="PAGE_SIZE"
        :sibling-count="1"
        size="sm"
        @update:page="changePage"
      />
    </div>
  </AppPage>
</template>
