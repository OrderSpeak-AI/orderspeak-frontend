<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { Product } from '~/types/product'

const { t } = useI18n()
const props = defineProps<{
  products: Product[]
  canEdit: boolean
}>()

const emit = defineEmits<{
  edit: [product: Product]
}>()

const RIGHT_ALIGNED = { class: { th: 'text-end', td: 'text-end' } }

const columns = computed<TableColumn<Product>[]>(() => [
  { accessorKey: 'name', header: t('products.columns.product') },
  { accessorKey: 'category', header: t('products.columns.category') },
  { accessorKey: 'wholesaleUnitPrice', header: t('products.columns.wholesaleUnit'), meta: RIGHT_ALIGNED },
  { accessorKey: 'wholesaleCartonPrice', header: t('products.columns.wholesaleCarton'), meta: RIGHT_ALIGNED },
  { accessorKey: 'retailUnitPrice', header: t('products.columns.retailUnit'), meta: RIGHT_ALIGNED },
  { accessorKey: 'stockUnits', header: t('products.columns.stockUnits'), meta: RIGHT_ALIGNED },
  ...(props.canEdit
    ? [{ id: 'actions', header: () => h('span', { class: 'sr-only' }, t('products.columns.actions')), meta: { class: { th: 'w-12', td: 'w-12 text-end' } } }]
    : []),
])
</script>

<template>
  <!-- Keyed on permission: UTable does not pick up column changes after mount (e.g. a role switch). -->
  <UTable
    :key="canEdit ? 'editable' : 'read-only'"
    :data="products"
    :columns="columns"
    class="hidden md:block"
  >
    <template #name-cell="{ row }">
      <p class="font-medium text-highlighted">
        {{ row.original.name }} <span
          class="font-normal text-muted"
        >{{ row.original.packSize }}</span>
      </p>
      <p class="mt-0.5 text-xs text-muted">
        {{ row.original.brand }} · <span class="font-mono">{{ row.original.sku }}</span>
      </p>
    </template>
    <template #category-cell="{ row }">
      <span class="text-muted">{{ row.original.category }}</span>
    </template>
    <template #wholesaleUnitPrice-cell="{ row }">
      <span class="figure text-highlighted">{{ formatNumber(row.original.wholesaleUnitPrice) }}</span>
    </template>
    <template #wholesaleCartonPrice-cell="{ row }">
      <span class="figure text-highlighted">{{ formatNumber(row.original.wholesaleCartonPrice) }}</span>
      <span class="block text-xs text-muted">{{ row.original.unitsPerCarton }} {{ $t('orders.perCarton') }}</span>
    </template>
    <template #retailUnitPrice-cell="{ row }">
      <span class="figure text-muted">{{ formatNumber(row.original.retailUnitPrice) }}</span>
    </template>
    <template #stockUnits-cell="{ row }">
      <span class="inline-flex items-center gap-1.5">
        <ToneChip
          v-if="row.original.isLowStock"
          :label="$t('stock.lowShort')"
          tone="attention"
        />
        <span
          class="figure font-semibold"
          :class="row.original.isLowStock ? 'text-ochre-800' : 'text-highlighted'"
        >{{ formatNumber(row.original.stockUnits) }}</span>
      </span>
      <span class="figure block text-xs text-muted">{{ formatStockBreakdown(row.original.stockUnits, row.original.unitsPerCarton) }}</span>
    </template>
    <template #actions-cell="{ row }">
      <UButton
        icon="i-lucide-pencil"
        size="sm"
        color="neutral"
        variant="ghost"
        :aria-label="$t('products.editNamed', { name: `${row.original.name} ${row.original.packSize}` })"
        @click="emit('edit', row.original)"
      />
    </template>
  </UTable>

  <ul class="divide-y divide-(--ui-border-muted) md:hidden">
    <li
      v-for="product in products"
      :key="product.id"
      class="flex items-start gap-3 px-4 py-3"
    >
      <div class="min-w-0 flex-1">
        <p class="text-sm font-medium text-highlighted">
          {{ product.name }} <span
            class="font-normal text-muted"
          >{{ product.packSize }}</span>
        </p>
        <p class="mt-0.5 truncate text-xs text-muted">
          <span class="font-mono">{{ product.sku }}</span> · {{ product.category }}
        </p>
        <p class="figure mt-1.5 text-xs text-muted">
          {{ $t('products.wholesale') }} <span class="text-highlighted">{{ formatNumber(product.wholesaleUnitPrice) }}</span> {{ $t('orders.perUnit') }} ·
          <span class="text-highlighted">{{ formatNumber(product.wholesaleCartonPrice) }}</span> {{ $t('orders.perCarton') }}
        </p>
      </div>
      <div class="shrink-0 text-end">
        <p class="flex items-center justify-end gap-1.5">
          <ToneChip
            v-if="product.isLowStock"
            :label="$t('stock.lowShort')"
            tone="attention"
          />
          <span
            class="figure text-sm font-semibold"
            :class="product.isLowStock ? 'text-ochre-800' : 'text-highlighted'"
          >{{ formatNumber(product.stockUnits) }}</span>
        </p>
        <p class="figure text-[11px] text-muted">
          {{ formatStockBreakdown(product.stockUnits, product.unitsPerCarton) }}
        </p>
        <UButton
          v-if="canEdit"
          class="mt-1 -me-2"
          icon="i-lucide-pencil"
          size="xs"
          color="neutral"
          variant="ghost"
          :label="$t('products.editShort')"
          :aria-label="$t('products.editNamed', { name: `${product.name} ${product.packSize}` })"
          @click="emit('edit', product)"
        />
      </div>
    </li>
  </ul>
</template>
