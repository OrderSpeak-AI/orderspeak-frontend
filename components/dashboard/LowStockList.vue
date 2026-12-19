<script setup lang="ts">
import type { Product } from '~/types/product'

const props = defineProps<{
  products: Product[]
  isLoading: boolean
}>()

const SKELETON_ROW_COUNT = 3

const sortedProducts = computed(() =>
  [...props.products].sort((first, second) => first.stockUnits - second.stockUnits),
)
</script>

<template>
  <SectionPanel
    title="Low stock"
    :meta="isLoading ? undefined : `${products.length} products`"
    is-flush
  >
    <template #actions>
      <UButton
        :to="{ path: '/products', query: { lowStock: '1' } }"
        size="xs"
        color="neutral"
        variant="ghost"
        trailing-icon="i-lucide-arrow-right"
        label="Inventory"
      />
    </template>

    <ul
      v-if="isLoading && products.length === 0"
      aria-busy="true"
      class="divide-y divide-(--ui-border-muted)"
    >
      <li
        v-for="index in SKELETON_ROW_COUNT"
        :key="index"
        class="flex items-center justify-between gap-3 px-4 py-2.5"
      >
        <div class="space-y-1.5">
          <USkeleton class="h-3.5 w-32" />
          <USkeleton class="h-3 w-24" />
        </div>
        <USkeleton class="h-4 w-10" />
      </li>
    </ul>

    <EmptyState
      v-else-if="products.length === 0"
      title="Stock levels are healthy"
    />

    <ul
      v-else
      class="divide-y divide-(--ui-border-muted)"
    >
      <li
        v-for="product in sortedProducts"
        :key="product.id"
        class="flex items-center justify-between gap-3 px-4 py-2.5"
      >
        <div class="min-w-0">
          <p class="truncate text-sm font-medium text-highlighted">
            {{ product.name }}
          </p>
          <p class="truncate text-xs text-muted">
            {{ product.packSize }} · <span class="font-mono">{{ product.sku }}</span>
          </p>
        </div>
        <p class="shrink-0 text-right">
          <span class="figure block text-sm font-semibold text-ochre-700">{{ formatNumber(product.stockUnits) }}</span>
          <span class="block text-[11px] text-muted">units left</span>
        </p>
      </li>
    </ul>
  </SectionPanel>
</template>
