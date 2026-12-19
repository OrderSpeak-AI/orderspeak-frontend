<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { Product } from '~/types/product'

const props = defineProps<{
  products: Product[]
  canEdit: boolean
}>()

const emit = defineEmits<{
  edit: [product: Product]
}>()

const RIGHT_ALIGNED = { class: { th: 'text-right', td: 'text-right' } }

const columns = computed<TableColumn<Product>[]>(() => [
  { accessorKey: 'name', header: 'Product' },
  { accessorKey: 'category', header: 'Category' },
  { accessorKey: 'wholesaleUnitPrice', header: 'Wholesale / unit', meta: RIGHT_ALIGNED },
  { accessorKey: 'wholesaleCartonPrice', header: 'Wholesale / ctn', meta: RIGHT_ALIGNED },
  { accessorKey: 'retailUnitPrice', header: 'Retail / unit', meta: RIGHT_ALIGNED },
  { accessorKey: 'stockUnits', header: 'Stock (units)', meta: RIGHT_ALIGNED },
  ...(props.canEdit
    ? [{ id: 'actions', header: () => h('span', { class: 'sr-only' }, 'Actions'), meta: { class: { th: 'w-12', td: 'w-12 text-right' } } }]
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
        {{ row.original.name }} <span class="font-normal text-muted">{{ row.original.packSize }}</span>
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
      <span class="block text-xs text-muted">{{ row.original.unitsPerCarton }} / ctn</span>
    </template>
    <template #retailUnitPrice-cell="{ row }">
      <span class="figure text-muted">{{ formatNumber(row.original.retailUnitPrice) }}</span>
    </template>
    <template #stockUnits-cell="{ row }">
      <span class="inline-flex items-center gap-1.5">
        <ToneChip
          v-if="row.original.isLowStock"
          label="Low"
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
        :aria-label="`Edit ${row.original.name} ${row.original.packSize}`"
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
          {{ product.name }} <span class="font-normal text-muted">{{ product.packSize }}</span>
        </p>
        <p class="mt-0.5 truncate text-xs text-muted">
          <span class="font-mono">{{ product.sku }}</span> · {{ product.category }}
        </p>
        <p class="figure mt-1.5 text-xs text-muted">
          Wholesale <span class="text-highlighted">{{ formatNumber(product.wholesaleUnitPrice) }}</span> / unit ·
          <span class="text-highlighted">{{ formatNumber(product.wholesaleCartonPrice) }}</span> / ctn
        </p>
      </div>
      <div class="shrink-0 text-right">
        <p class="flex items-center justify-end gap-1.5">
          <ToneChip
            v-if="product.isLowStock"
            label="Low"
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
          label="Edit"
          :aria-label="`Edit ${product.name} ${product.packSize}`"
          @click="emit('edit', product)"
        />
      </div>
    </li>
  </ul>
</template>
