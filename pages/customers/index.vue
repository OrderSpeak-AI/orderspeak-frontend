<script setup lang="ts">
import type { CustomerListParams } from '~/types/customer'

const PAGE_SIZE = 25
const SEARCH_DEBOUNCE_MS = 300
const SKELETON_ROW_COUNT = 6

const route = useRoute()
const router = useRouter()

function readQueryString(key: string): string | undefined {
  const value = route.query[key]
  return typeof value === 'string' && value ? value : undefined
}

const searchFilter = computed(() => readQueryString('search'))
const currentPage = computed(() => Math.max(1, Number(readQueryString('page') ?? 1) || 1))

const listParams = computed<CustomerListParams>(() => ({
  search: searchFilter.value,
  page: currentPage.value,
  pageSize: PAGE_SIZE,
}))

const { data, status, error, refresh } = useCustomers(listParams)

const customers = computed(() => data.value?.items ?? [])
const totalCustomers = computed(() => data.value?.total ?? 0)
const isLoading = computed(() => status.value === 'pending')

function updateQuery(changes: Record<string, string | undefined>) {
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

function changePage(page: number) {
  updateQuery({ page: page > 1 ? String(page) : undefined })
}

function clearSearch() {
  searchInput.value = ''
  void router.replace({ query: {} })
}

const resultMeta = computed(() => {
  if (!data.value) return undefined
  const { page, pageSize, total, items } = data.value
  if (total === 0) return '0 retailers'
  const firstIndex = (page - 1) * pageSize + 1
  return translate('common.range', { start: formatNumber(firstIndex), end: formatNumber(firstIndex + items.length - 1), total: formatNumber(total) })
})
</script>

<template>
  <AppPage :title="$t('nav.customers.label')">
    <div class="mb-3">
      <UInput
        v-model="searchInput"
        icon="i-lucide-search"
        :placeholder="$t('customers.searchPlaceholder')"
        :aria-label="$t('customers.searchLabel')"
        class="w-full sm:w-80"
      />
    </div>

    <SectionPanel
      data-tour="customers-list"
      :title="$t('customers.retailers')"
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
          class="flex items-center gap-3 px-4 py-3"
        >
          <USkeleton class="size-8 shrink-0" />
          <div class="space-y-1.5">
            <USkeleton class="h-3.5 w-40" />
            <USkeleton class="h-3 w-24" />
          </div>
          <USkeleton class="ms-auto h-3.5 w-16" />
        </li>
      </ul>

      <EmptyState
        v-else-if="customers.length === 0"
        :title="searchFilter ? $t('customers.noMatch') : $t('customers.noneYet')"
        :description="searchFilter ? $t('customers.noMatchHint') : $t('customers.noneYetHint')"
      >
        <template
          v-if="searchFilter"
          #actions
        >
          <UButton
            size="sm"
            color="neutral"
            variant="outline"
            :label="$t('customers.clearSearch')"
            @click="clearSearch"
          />
        </template>
      </EmptyState>

      <div
        v-else
        class="transition-opacity"
        :class="isLoading && 'opacity-60'"
        :aria-busy="isLoading"
      >
        <CustomersTable :customers="customers" />
      </div>
    </SectionPanel>

    <div
      v-if="totalCustomers > PAGE_SIZE"
      class="mt-3 flex justify-center md:justify-end"
    >
      <UPagination
        :page="currentPage"
        :total="totalCustomers"
        :items-per-page="PAGE_SIZE"
        :sibling-count="1"
        size="sm"
        @update:page="changePage"
      />
    </div>
  </AppPage>
</template>
