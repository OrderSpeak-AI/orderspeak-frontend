<script setup lang="ts">
import type { OrderSummary } from '~/types/order'

/**
 * A short list of orders in one status (e.g. confirmed orders waiting to be fulfilled).
 * Each row opens the order, where the actual action (fulfil, cancel) is taken.
 */
const props = withDefaults(defineProps<{
  title: string
  orders: OrderSummary[] | null
  /** Total matching orders on the server, which can exceed the rows shown */
  total: number | null
  isLoading: boolean
  errorMessage: string | null
  emptyTitle: string
  emptyDescription?: string
  viewAllTo: { path: string, query?: Record<string, string> }
}>(), {
  emptyDescription: undefined,
})

defineEmits<{
  retry: []
}>()

const SKELETON_ROW_COUNT = 3
const ROW_GRID = 'sm:grid sm:grid-cols-[6.5rem_minmax(0,1fr)_8rem_6.5rem] sm:items-center sm:gap-4'

const meta = computed(() => (props.total === null ? undefined : formatNumber(props.total)))
</script>

<template>
  <SectionPanel
    :title="title"
    :meta="meta"
    is-flush
  >
    <template #actions>
      <UButton
        :to="viewAllTo"
        size="xs"
        color="neutral"
        variant="ghost"
        trailing-icon="i-lucide-arrow-right"
        :label="$t('common.viewAll')"
      />
    </template>

    <ErrorState
      v-if="errorMessage"
      :message="errorMessage"
      :is-retrying="isLoading"
      @retry="$emit('retry')"
    />

    <ul
      v-else-if="isLoading && !orders"
      aria-busy="true"
      class="divide-y divide-(--ui-border-muted)"
    >
      <li
        v-for="index in SKELETON_ROW_COUNT"
        :key="index"
        class="flex items-center justify-between gap-3 px-4 py-3"
      >
        <USkeleton class="h-3.5 w-48" />
        <USkeleton class="h-7 w-20" />
      </li>
    </ul>

    <EmptyState
      v-else-if="!orders || orders.length === 0"
      :title="emptyTitle"
      :description="emptyDescription"
    />

    <div
      v-else
      role="table"
      :aria-label="title"
    >
      <div
        role="row"
        class="hidden border-b border-default bg-muted px-4 py-2 text-xs font-medium text-muted"
        :class="ROW_GRID"
      >
        <span role="columnheader">{{ $t('orders.columns.order') }}</span>
        <span role="columnheader">{{ $t('orders.columns.retailer') }}</span>
        <span
          role="columnheader"
          class="text-end"
        >{{ $t('orders.columns.totalPkr') }}</span>
        <span
          role="columnheader"
          class="sr-only"
        >{{ $t('orders.columns.action') }}</span>
      </div>
      <div
        v-for="order in orders"
        :key="order.id"
        role="row"
        class="flex items-center gap-3 border-b border-(--ui-border-muted) px-4 py-2.5 last:border-b-0"
        :class="ROW_GRID"
      >
        <span
          role="cell"
          class="font-mono text-sm font-medium text-highlighted"
        >{{ order.orderNumber }}</span>
        <span
          role="cell"
          class="min-w-0 flex-1 truncate text-sm text-highlighted"
        >{{ order.customerName }}</span>
        <span
          role="cell"
          class="figure hidden text-end text-sm font-medium text-highlighted sm:block"
        >{{ order.total === null ? '—' : formatNumber(order.total) }}</span>
        <span
          role="cell"
          class="shrink-0 text-end"
        >
          <UButton
            :to="`/orders/${order.id}`"
            size="xs"
            color="neutral"
            variant="outline"
            trailing-icon="i-lucide-arrow-right"
            :label="$t('common.review')"
            :aria-label="$t('orders.reviewFor', { number: order.orderNumber, customer: order.customerName })"
          />
        </span>
      </div>
    </div>
  </SectionPanel>
</template>
