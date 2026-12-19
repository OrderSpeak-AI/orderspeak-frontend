<script setup lang="ts">
import { PERMISSIONS } from '~/constants/roles'
import type { Product, ProductImportResult, ProductListParams } from '~/types/product'

const PAGE_SIZE = 25
const SEARCH_DEBOUNCE_MS = 300
const SKELETON_ROW_COUNT = 8

const route = useRoute()
const router = useRouter()
const { can } = usePermissions()

const canEdit = computed(() => can(PERMISSIONS.ProductsWrite))
const canImport = computed(() => can(PERMISSIONS.ProductsImport))

function readQueryString(key: string): string | undefined {
  const value = route.query[key]
  return typeof value === 'string' && value ? value : undefined
}

const searchFilter = computed(() => readQueryString('search'))
const isLowStockOnly = computed(() => readQueryString('lowStock') === '1')
const currentPage = computed(() => Math.max(1, Number(readQueryString('page') ?? 1) || 1))

const listParams = computed<ProductListParams>(() => ({
  search: searchFilter.value,
  isLowStock: isLowStockOnly.value ? true : undefined,
  page: currentPage.value,
  pageSize: PAGE_SIZE,
}))

const { data, status, error, refresh, replaceProduct } = useProducts(listParams)

const products = computed(() => data.value?.items ?? [])
const totalProducts = computed(() => data.value?.total ?? 0)
const isLoading = computed(() => status.value === 'pending')
const hasActiveFilters = computed(() => Boolean(searchFilter.value || isLowStockOnly.value))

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

function setLowStockOnly(isEnabled: boolean) {
  updateQuery({ lowStock: isEnabled ? '1' : undefined })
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
  if (total === 0) return '0 products'
  const firstIndex = (page - 1) * pageSize + 1
  return `${formatNumber(firstIndex)}–${formatNumber(firstIndex + items.length - 1)} of ${formatNumber(total)}`
})

// Editing
const editingProduct = ref<Product | null>(null)
const isEditOpen = ref(false)

function openEditor(product: Product) {
  editingProduct.value = product
  isEditOpen.value = true
}

function handleSaved(updated: Product) {
  // A product that is no longer low on stock leaves the low-stock view on the next load.
  if (isLowStockOnly.value && !updated.isLowStock) void refresh()
  else replaceProduct(updated)
}

// Import
const isImportOpen = ref(false)

function openImport() {
  isImportOpen.value = true
}

function handleImported(result: ProductImportResult) {
  if (result.createdCount + result.updatedCount > 0) void refresh()
}
</script>

<template>
  <AppPage title="Products & Inventory">
    <template #actions>
      <span
        v-if="!canEdit"
        class="hidden items-center gap-1.5 text-xs text-muted sm:inline-flex"
      >
        <UIcon
          name="i-lucide-eye"
          class="size-3.5"
        />
        View only
      </span>
      <UButton
        v-if="canImport"
        size="sm"
        icon="i-lucide-upload"
        label="Import CSV"
        @click="openImport"
      />
    </template>

    <div class="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
      <UInput
        v-model="searchInput"
        icon="i-lucide-search"
        placeholder="Search name, brand, SKU or category"
        aria-label="Search products"
        class="w-full sm:w-80"
      />
      <div
        role="group"
        aria-label="Filter by stock"
        class="flex gap-1"
      >
        <button
          v-for="option in [{ label: 'All products', value: false }, { label: 'Low stock', value: true }]"
          :key="option.label"
          type="button"
          class="flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          :class="isLowStockOnly === option.value
            ? 'border-petrol-200 bg-petrol-50 text-petrol-600'
            : 'border-transparent text-muted hover:bg-default hover:text-highlighted'"
          :aria-pressed="isLowStockOnly === option.value"
          @click="setLowStockOnly(option.value)"
        >
          <span
            v-if="option.value"
            class="size-1.5 rounded-full bg-ochre-500"
            aria-hidden="true"
          />
          {{ option.label }}
        </button>
      </div>
    </div>

    <SectionPanel
      title="Catalogue"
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
          <div class="space-y-1.5">
            <USkeleton class="h-3.5 w-40" />
            <USkeleton class="h-3 w-28" />
          </div>
          <USkeleton class="ms-auto h-3.5 w-16" />
        </li>
      </ul>

      <EmptyState
        v-else-if="products.length === 0"
        :title="hasActiveFilters ? (isLowStockOnly && !searchFilter ? 'Stock levels are healthy' : 'No products match') : 'No products yet'"
        :description="hasActiveFilters
          ? (isLowStockOnly && !searchFilter ? 'No product is below its low-stock level.' : 'Try another search term or filter.')
          : 'Import your catalogue from a CSV file to get started.'"
      >
        <template #actions>
          <UButton
            v-if="hasActiveFilters"
            size="sm"
            color="neutral"
            variant="outline"
            label="Clear filters"
            @click="clearFilters"
          />
          <UButton
            v-else-if="canImport"
            size="sm"
            icon="i-lucide-upload"
            label="Import CSV"
            @click="openImport"
          />
        </template>
      </EmptyState>

      <div
        v-else
        class="transition-opacity"
        :class="isLoading && 'opacity-60'"
        :aria-busy="isLoading"
      >
        <ProductsTable
          :products="products"
          :can-edit="canEdit"
          @edit="openEditor"
        />
      </div>
    </SectionPanel>

    <div
      v-if="totalProducts > PAGE_SIZE"
      class="mt-3 flex justify-center md:justify-end"
    >
      <UPagination
        :page="currentPage"
        :total="totalProducts"
        :items-per-page="PAGE_SIZE"
        :sibling-count="1"
        size="sm"
        @update:page="changePage"
      />
    </div>

    <ProductEditSlideover
      v-model:open="isEditOpen"
      :product="editingProduct"
      @saved="handleSaved"
    />
    <ProductImportModal
      v-if="canImport"
      v-model:open="isImportOpen"
      @imported="handleImported"
    />
  </AppPage>
</template>
