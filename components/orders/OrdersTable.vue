<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { OrderSummary } from '~/types/order'

const { t } = useI18n()
const props = withDefaults(defineProps<{
  orders: OrderSummary[]
  /** Hides the retailer column when the table already sits on a retailer's page. */
  isCustomerHidden?: boolean
}>(), {
  isCustomerHidden: false,
})

const { downloadingOrderId, downloadInvoice } = useInvoiceDownload()

const RIGHT_ALIGNED = { class: { th: 'text-end', td: 'text-end' } }

const columns = computed<TableColumn<OrderSummary>[]>(() => [
  { accessorKey: 'orderNumber', header: t('orders.columns.order') },
  ...(props.isCustomerHidden ? [] : [{ accessorKey: 'customerName', header: t('orders.columns.retailer') }]),
  { accessorKey: 'status', header: t('orders.columns.status') },
  { accessorKey: 'itemCount', header: t('orders.columns.items'), meta: RIGHT_ALIGNED },
  { accessorKey: 'total', header: t('orders.columns.totalPkr'), meta: RIGHT_ALIGNED },
  { accessorKey: 'createdAt', header: t('orders.columns.placed'), meta: RIGHT_ALIGNED },
  { id: 'invoice', header: () => h('span', { class: 'sr-only' }, t('orders.invoice')), meta: { class: { th: 'w-12', td: 'w-12 text-end' } } },
])
</script>

<template>
  <!-- Wide screens: table; each row is one stretched link to the order. -->
  <UTable
    :data="orders"
    :columns="columns"
    class="hidden md:block"
    :ui="{ tr: 'relative transition-colors hover:bg-[#fafaf7] focus-within:bg-[#fafaf7]' }"
  >
    <template #orderNumber-cell="{ row }">
      <NuxtLink
        :to="`/orders/${row.original.id}`"
        class="font-mono text-[13px] font-medium text-highlighted after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
      >{{ row.original.orderNumber }}</NuxtLink>
    </template>
    <template #customerName-cell="{ row }">
      <span class="text-highlighted">{{ row.original.customerName }}</span>
    </template>
    <template #status-cell="{ row }">
      <StatusBadge :status="row.original.status" />
    </template>
    <template #itemCount-cell="{ row }">
      <span class="figure">{{ row.original.itemCount }}</span>
    </template>
    <template #total-cell="{ row }">
      <span
        v-if="row.original.total === null"
        class="text-muted"
      >{{ $t('orders.pending') }}</span>
      <span
        v-else
        class="figure font-medium text-highlighted"
      >{{ formatNumber(row.original.total) }}</span>
    </template>
    <template #createdAt-cell="{ row }">
      <time
        :datetime="row.original.createdAt"
        class="figure whitespace-nowrap text-muted"
      >{{ formatDateTime(row.original.createdAt) }}</time>
    </template>
    <template #invoice-cell="{ row }">
      <!-- z-index lifts the button above the row's stretched link. -->
      <UButton
        v-if="row.original.hasInvoice"
        class="relative z-[1]"
        icon="i-lucide-file-down"
        size="sm"
        color="neutral"
        variant="ghost"
        :loading="downloadingOrderId === row.original.id"
        :aria-label="$t('orders.downloadInvoiceFor', { number: row.original.orderNumber })"
        @click="downloadInvoice(row.original)"
      />
    </template>
  </UTable>

  <!-- Phones: stacked rows keep every field readable without horizontal scrolling. -->
  <ul class="divide-y divide-(--ui-border-muted) md:hidden">
    <li
      v-for="order in orders"
      :key="order.id"
    >
      <NuxtLink
        :to="`/orders/${order.id}`"
        class="block px-4 py-3 transition-colors hover:bg-[#fafaf7] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      >
        <span class="flex items-center gap-2">
          <span class="font-mono text-[13px] font-medium text-highlighted">{{ order.orderNumber }}</span>
          <StatusBadge :status="order.status" />
          <span
            v-if="order.total !== null"
            class="figure ms-auto text-sm font-medium text-highlighted"
          >{{ formatNumber(order.total) }}</span>
          <span
            v-else
            class="ms-auto text-sm text-muted"
          >{{ $t('orders.pending') }}</span>
        </span>
        <span class="mt-1 flex items-center gap-2 text-[13px] text-muted">
          <template v-if="isCustomerHidden">
            <span class="figure min-w-0 flex-1 truncate text-default">{{ formatDateTime(order.createdAt) }}</span>
            <span class="figure shrink-0">{{ translatePlural('units.item', order.itemCount) }}</span>
          </template>
          <template v-else>
            <span class="min-w-0 flex-1 truncate text-default">{{ order.customerName }}</span>
            <span class="figure shrink-0">{{ translatePlural('units.item', order.itemCount) }} · {{ formatShortRelativeTime(order.createdAt) }}</span>
          </template>
        </span>
      </NuxtLink>
    </li>
  </ul>
</template>
