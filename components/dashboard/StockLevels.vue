<script setup lang="ts">
import type { EntityId } from '~/types/api'
import type { Product, ProductListParams } from '~/types/product'
import { toApiError } from '~/utils/apiError'

/**
 * Inventory overview stock table: search, an All / Low stock switch and short pages.
 * Selecting a row opens the stock update panel. The full catalogue (prices, import)
 * stays on the Products page.
 */
defineProps<{
  selectedId: EntityId | null
  /** Low-stock total from the dashboard summary, shown on the filter chip */
  lowStockCount: number | null
}>()

const { t } = useI18n()
const emit = defineEmits<{
  select: [product: Product]
}>()

const PAGE_SIZE = 6
const SEARCH_DEBOUNCE_MS = 300
const ROW_GRID = 'sm:grid sm:grid-cols-[minmax(0,1fr)_4.5rem_6rem_8rem_1rem] sm:items-center sm:gap-4'

const searchInput = ref('')
const search = ref('')
const isLowStockOnly = ref(false)
const page = ref(1)

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(searchInput, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    search.value = value.trim()
    page.value = 1
  }, SEARCH_DEBOUNCE_MS)
})
onBeforeUnmount(() => clearTimeout(searchTimer))

function setLowStockOnly(value: boolean) {
  isLowStockOnly.value = value
  page.value = 1
}

const params = computed<ProductListParams>(() => ({
  search: search.value || undefined,
  isLowStock: isLowStockOnly.value ? true : undefined,
  page: page.value,
  pageSize: PAGE_SIZE,
}))

const { data, status, error, refresh, replaceProduct } = useProducts(params, 'dashboard:stock-levels')

defineExpose({ refresh, replaceProduct, products: computed(() => data.value?.items ?? []) })

const products = computed(() => data.value?.items ?? [])
const total = computed(() => data.value?.total ?? 0)
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
const rangeLabel = computed(() => {
  const response = data.value
  if (!response || response.total === 0) return null
  const start = (response.page - 1) * response.pageSize + 1
  return t('common.range', { start: formatNumber(start), end: formatNumber(start + response.items.length - 1), total: formatNumber(response.total) })
})
const errorMessage = computed(() => (error.value ? toApiError(error.value).message : null))

type StockTone = 'danger' | 'attention' | 'success'

function getStockStatus(product: Product): { label: string, tone: StockTone } {
  if (product.stockUnits === 0) return { label: t('stock.status.out'), tone: 'danger' }
  if (product.isLowStock) return { label: t('stock.status.low'), tone: 'attention' }
  return { label: t('stock.status.in'), tone: 'success' }
}

function goToPage(nextPage: number) {
  page.value = Math.min(Math.max(1, nextPage), pageCount.value)
}
</script>

<template>
  <section class="flex min-w-0 flex-col rounded-lg border border-default bg-default">
    <header class="flex flex-wrap items-center gap-3 px-4 pt-4 pb-3">
      <h2 class="me-auto text-base font-semibold text-highlighted">
        {{ $t('stock.levels') }}
      </h2>
      <UInput
        v-model="searchInput"
        icon="i-lucide-search"
        :placeholder="$t('products.searchPlaceholder')"
        :aria-label="$t('products.searchLabel')"
        class="w-full sm:w-64"
      />
      <div
        class="flex w-full gap-2"
        role="group"
        :aria-label="$t('stock.filter')"
      >
        <UButton
          size="sm"
          :color="isLowStockOnly ? 'neutral' : 'primary'"
          :variant="isLowStockOnly ? 'ghost' : 'soft'"
          :label="$t('stock.allProducts')"
          :aria-pressed="!isLowStockOnly"
          @click="setLowStockOnly(false)"
        />
        <UButton
          size="sm"
          :color="isLowStockOnly ? 'primary' : 'neutral'"
          :variant="isLowStockOnly ? 'soft' : 'ghost'"
          :aria-pressed="isLowStockOnly"
          @click="setLowStockOnly(true)"
        >
          {{ $t('stock.status.low') }}
          <span
            v-if="lowStockCount !== null"
            class="figure rounded-sm bg-ochre-100 px-1.5 text-xs text-ochre-800"
          >{{ lowStockCount }}</span>
        </UButton>
      </div>
    </header>

    <ErrorState
      v-if="errorMessage"
      :message="errorMessage"
      :is-retrying="status === 'pending'"
      @retry="refresh()"
    />

    <template v-else>
      <div
        role="row"
        class="hidden border-y border-default bg-muted px-4 py-2 text-xs font-medium text-muted"
        :class="ROW_GRID"
      >
        <span>{{ $t('products.columns.product') }}</span>
        <span>{{ $t('products.columns.pack') }}</span>
        <span class="text-end">{{ $t('products.columns.available') }}</span>
        <span>{{ $t('products.columns.stockStatus') }}</span>
        <span class="sr-only">{{ $t('common.select') }}</span>
      </div>

      <ul
        v-if="status === 'pending' && products.length === 0"
        aria-busy="true"
        class="divide-y divide-(--ui-border-muted) border-t border-default sm:border-t-0"
      >
        <li
          v-for="index in PAGE_SIZE"
          :key="index"
          class="flex items-center justify-between gap-3 px-4 py-3"
        >
          <div class="space-y-1.5">
            <USkeleton class="h-3.5 w-40" />
            <USkeleton class="h-3 w-24" />
          </div>
          <USkeleton class="h-5 w-20" />
        </li>
      </ul>

      <EmptyState
        v-else-if="products.length === 0"
        :title="isLowStockOnly ? $t('stock.noLowStock') : $t('products.noneFound')"
        :description="search ? $t('products.tryDifferentSearch') : undefined"
      />

      <ul
        v-else
        class="divide-y divide-(--ui-border-muted) border-t border-default sm:border-t-0"
        :class="status === 'pending' && 'opacity-60'"
      >
        <li
          v-for="product in products"
          :key="product.id"
        >
          <button
            type="button"
            class="relative flex w-full items-center gap-3 px-4 py-3 text-start transition-colors hover:bg-ink-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            :class="[ROW_GRID, selectedId === product.id && 'bg-petrol-50 hover:bg-petrol-50']"
            :aria-current="selectedId === product.id ? 'true' : undefined"
            :aria-label="$t('stock.rowLabel', { name: `${product.name} ${product.packSize}`, units: translatePlural('units.unit', product.stockUnits), status: getStockStatus(product).label })"
            @click="emit('select', product)"
          >
            <span
              v-if="selectedId === product.id"
              class="absolute inset-y-0 start-0 w-1 bg-petrol-500"
              aria-hidden="true"
            />
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm font-medium text-highlighted">
                {{ product.name }} <span
                  class="font-normal text-muted sm:hidden"
                >{{ product.packSize }}</span>
              </span>
              <span class="block truncate font-mono text-xs text-muted">{{ product.sku }}</span>
            </span>
            <span
              class="hidden text-sm text-highlighted sm:block"
              dir="ltr"
            >{{ product.packSize }}</span>
            <span
              class="figure shrink-0 text-end text-sm font-medium"
              :class="getStockStatus(product).tone === 'success' ? 'text-highlighted' : getStockStatus(product).tone === 'danger' ? 'max-sm:text-brick-700 sm:text-highlighted' : 'max-sm:text-ochre-800 sm:text-highlighted'"
            >
              <span
                v-if="getStockStatus(product).tone !== 'success'"
                class="me-1.5 inline-block size-1.5 rounded-full align-middle sm:hidden"
                :class="getStockStatus(product).tone === 'danger' ? 'bg-brick-500' : 'bg-ochre-500'"
                aria-hidden="true"
              />{{ formatNumber(product.stockUnits) }}<span class="ms-1 text-muted">{{ $t('units.unitsWord') }}</span>
            </span>
            <span class="hidden sm:block">
              <ToneChip
                :label="getStockStatus(product).label"
                :tone="getStockStatus(product).tone"
              />
            </span>
            <UIcon
              name="i-lucide-chevron-right"
              class="size-4 shrink-0 text-muted"
              aria-hidden="true"
            />
          </button>
        </li>
      </ul>

      <footer
        v-if="rangeLabel"
        class="flex items-center justify-between gap-3 border-t border-default px-4 py-2.5"
      >
        <span class="figure text-xs text-muted">{{ rangeLabel }}</span>
        <div class="flex gap-1.5">
          <UButton
            size="xs"
            color="neutral"
            variant="outline"
            icon="i-lucide-chevron-left"
            :aria-label="$t('common.previousPage')"
            :disabled="page <= 1"
            @click="goToPage(page - 1)"
          />
          <UButton
            size="xs"
            color="neutral"
            variant="outline"
            icon="i-lucide-chevron-right"
            :aria-label="$t('common.nextPage')"
            :disabled="page >= pageCount"
            @click="goToPage(page + 1)"
          />
        </div>
      </footer>
    </template>
  </section>
</template>
