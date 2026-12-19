<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { OrderSummary } from '~/types/order'

defineProps<{
  orders: OrderSummary[]
  isLoading: boolean
}>()

const SKELETON_ROW_COUNT = 5

const RIGHT_ALIGNED = { class: { th: 'text-right', td: 'text-right' } }

const columns: TableColumn<OrderSummary>[] = [
  { accessorKey: 'orderNumber', header: 'Order' },
  { accessorKey: 'customerName', header: 'Retailer' },
  { accessorKey: 'status', header: 'Status' },
  { accessorKey: 'itemCount', header: 'Items', meta: RIGHT_ALIGNED },
  { accessorKey: 'total', header: 'Total (PKR)', meta: RIGHT_ALIGNED },
  { accessorKey: 'createdAt', header: 'Placed', meta: RIGHT_ALIGNED },
]
</script>

<template>
  <SectionPanel
    title="Recent orders"
    is-flush
  >
    <template #actions>
      <UButton
        to="/orders"
        size="xs"
        color="neutral"
        variant="ghost"
        trailing-icon="i-lucide-arrow-right"
        label="All orders"
      />
    </template>

    <ul
      v-if="isLoading && orders.length === 0"
      aria-busy="true"
      class="divide-y divide-(--ui-border-muted)"
    >
      <li
        v-for="index in SKELETON_ROW_COUNT"
        :key="index"
        class="flex items-center gap-6 px-3 py-3"
      >
        <USkeleton class="h-3.5 w-16" />
        <USkeleton class="h-3.5 w-36" />
        <USkeleton class="h-4 w-24" />
        <USkeleton class="ms-auto h-3.5 w-16" />
      </li>
    </ul>

    <UTable
      v-else
      :data="orders"
      :columns="columns"
      empty="No orders yet."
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
        >Pending</span>
        <span
          v-else
          class="figure font-medium text-highlighted"
        >{{ formatNumber(row.original.total) }}</span>
      </template>
      <template #createdAt-cell="{ row }">
        <time
          :datetime="row.original.createdAt"
          :title="formatDateTime(row.original.createdAt)"
          class="figure text-muted"
        >{{ formatShortRelativeTime(row.original.createdAt) }}</time>
      </template>
    </UTable>
  </SectionPanel>
</template>
