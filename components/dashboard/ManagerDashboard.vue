<script setup lang="ts">
import { ORDER_STATUSES } from '~/constants/orderStatus'
import { PERMISSIONS } from '~/constants/roles'
import type { DashboardStatCell } from '~/types/dashboard'
import type { OrderListParams } from '~/types/order'
import type { Product, ProductImportResult, ProductListParams } from '~/types/product'
import { toApiError } from '~/utils/apiError'

/**
 * Inventory overview: the inventory manager's home. The PRD gives the manager products,
 * prices, stock and orders, so the page leads with stock levels and an in-place stock
 * update, plus the figures the manager tracks (stock, catalogue, orders, sales value).
 */
const { t, localeProperties } = useI18n()
const { can } = usePermissions()
const { summary } = useDashboard()

const canEditProducts = computed(() => can(PERMISSIONS.ProductsWrite))
const canImport = computed(() => can(PERMISSIONS.ProductsImport))

// Counts only: page size 1, the response total is what matters.
const catalogueParams = ref<ProductListParams>({ page: 1, pageSize: 1 })
const toFulfilParams = ref<OrderListParams>({ status: ORDER_STATUSES.Confirmed, page: 1, pageSize: 1 })
const catalogue = useProducts(catalogueParams, 'dashboard:catalogue-count')
const toFulfil = useOrders(toFulfilParams, 'dashboard:to-fulfil-count')

const lowStockCount = computed(() => summary.data.value?.lowStockProducts.length ?? null)

function formatCount(value: number | null | undefined): string | null {
  return value === null || value === undefined ? null : formatNumber(value)
}

const statCells = computed<DashboardStatCell[]>(() => {
  const cells: DashboardStatCell[] = [
    {
      label: t('dashboard.manager.lowStockProducts'),
      value: formatCount(lowStockCount.value),
      needsAttention: (lowStockCount.value ?? 0) > 0,
      to: { path: '/products', query: { lowStock: '1' } },
    },
    { label: t('dashboard.manager.catalogueProducts'), value: formatCount(catalogue.data.value?.total), to: '/products' },
    {
      label: t('dashboard.manager.ordersToFulfil'),
      value: formatCount(toFulfil.data.value?.total),
      to: { path: '/orders', query: { status: ORDER_STATUSES.Confirmed } },
    },
    {
      label: t('dashboard.manager.confirmedValue'),
      unit: t('common.pkr'),
      value: formatCount(summary.data.value?.confirmedOrderValue),
      to: '/orders',
    },
  ]
  return cells
})

const summaryErrorMessage = computed(() => (summary.error.value ? toApiError(summary.error.value).message : null))

const stockLevels = useTemplateRef('stockLevels')
const selectedProduct = ref<Product | null>(null)
const isMobileEditOpen = ref(false)

const isWide = useWideLayout()

// Wide screens: start with the first product on the page selected, as in the design.
watch(() => stockLevels.value?.products ?? [], (products) => {
  if (selectedProduct.value || products.length === 0) return
  if (isWide.value) selectedProduct.value = products[0] ?? null
})

function selectProduct(product: Product) {
  if (!canEditProducts.value) {
    void navigateTo({ path: '/products', query: { search: product.sku } })
    return
  }
  selectedProduct.value = product
  if (!isWide.value) isMobileEditOpen.value = true
}

function closeEditor() {
  selectedProduct.value = null
  isMobileEditOpen.value = false
}

function handleSaved(updated: Product) {
  selectedProduct.value = updated
  isMobileEditOpen.value = false
  stockLevels.value?.replaceProduct(updated)
  // Low-stock membership can change, so reload the list and the figures.
  void Promise.all([stockLevels.value?.refresh(), summary.refresh()])
}

const isImportOpen = ref(false)

function openImport() {
  isImportOpen.value = true
}

function handleImported(result: ProductImportResult) {
  if (result.createdCount + result.updatedCount === 0) return
  void Promise.all([stockLevels.value?.refresh(), summary.refresh(), catalogue.refresh()])
}
</script>

<template>
  <AppPage :title="$t('dashboard.manager.title')">
    <template #actions>
      <UButton
        v-if="canImport"
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-upload"
        :label="$t('dashboard.manager.importCsv')"
        class="hidden sm:inline-flex"
        @click="openImport"
      />
      <UButton
        to="/products"
        size="sm"
        trailing-icon="i-lucide-arrow-up-right"
        :label="$t('dashboard.manager.openCatalogue')"
      />
    </template>

    <div class="space-y-4">
      <SectionPanel
        v-if="summaryErrorMessage"
        :title="$t('dashboard.manager.overview')"
      >
        <ErrorState
          :message="summaryErrorMessage"
          :is-retrying="summary.status.value === 'pending'"
          @retry="summary.refresh()"
        />
      </SectionPanel>
      <DashboardStats
        v-else
        data-tour="dashboard-stats"
        :label="$t('dashboard.manager.figures')"
        :cells="statCells"
      />

      <div class="grid items-start gap-4 xl:grid-cols-12">
        <div class="min-w-0 xl:col-span-7">
          <StockLevels
            ref="stockLevels"
            data-tour="dashboard-stock"
            :selected-id="isWide ? selectedProduct?.id ?? null : null"
            :low-stock-count="lowStockCount"
            @select="selectProduct"
          />
        </div>

        <!-- Stock update: beside the table on wide screens, a slide-over on narrow ones -->
        <aside
          v-if="canEditProducts && isWide"
          class="min-w-0 xl:col-span-5"
          :aria-label="$t('stock.update')"
        >
          <SectionPanel :title="$t('stock.update')">
            <template
              v-if="selectedProduct"
              #actions
            >
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="ghost"
                size="xs"
                :aria-label="$t('stock.close')"
                @click="closeEditor"
              />
            </template>
            <StockUpdatePanel
              v-if="selectedProduct"
              :product="selectedProduct"
              @saved="handleSaved"
              @close="closeEditor"
            />
            <EmptyState
              v-else
              :title="$t('stock.selectProduct')"
              :description="$t('stock.selectProductHint')"
            />
          </SectionPanel>
        </aside>
      </div>
    </div>

    <USlideover
      v-if="canEditProducts"
      v-model:open="isMobileEditOpen"
      :side="localeProperties.dir === 'rtl' ? 'left' : 'right'"
      :title="$t('stock.update')"
      :ui="{ content: 'max-w-md' }"
    >
      <template #body>
        <StockUpdatePanel
          v-if="selectedProduct"
          :product="selectedProduct"
          @saved="handleSaved"
          @close="closeEditor"
        />
      </template>
    </USlideover>

    <ProductImportModal
      v-if="canImport"
      v-model:open="isImportOpen"
      @imported="handleImported"
    />
  </AppPage>
</template>
