<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { Customer } from '~/types/customer'

defineProps<{
  customers: Customer[]
}>()

const { t } = useI18n()
const RIGHT_ALIGNED = { class: { th: 'text-end', td: 'text-end' } }

const columns = computed<TableColumn<Customer>[]>(() => [
  { accessorKey: 'shopName', header: t('orders.columns.retailer') },
  { accessorKey: 'phone', header: t('customers.phone') },
  { accessorKey: 'city', header: t('customers.location') },
  { accessorKey: 'totalOrders', header: t('nav.orders.label'), meta: RIGHT_ALIGNED },
  { accessorKey: 'lastOrderAt', header: t('customers.lastOrder'), meta: RIGHT_ALIGNED },
])
</script>

<template>
  <UTable
    :data="customers"
    :columns="columns"
    class="hidden md:block"
    :ui="{ tr: 'relative transition-colors hover:bg-[#fafaf7] focus-within:bg-[#fafaf7]' }"
  >
    <template #shopName-cell="{ row }">
      <div class="flex items-center gap-3">
        <span
          class="flex size-8 shrink-0 items-center justify-center rounded-md bg-ink-100 text-xs font-semibold text-ink-700"
          aria-hidden="true"
        >{{ getInitials(row.original.shopName) }}</span>
        <div class="min-w-0">
          <NuxtLink
            :to="`/customers/${row.original.id}`"
            class="font-medium text-highlighted after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-primary"
          >{{ row.original.shopName }}</NuxtLink>
          <p class="text-xs text-muted">
            {{ row.original.ownerName }}
          </p>
        </div>
      </div>
    </template>
    <template #phone-cell="{ row }">
      <span
        class="figure whitespace-nowrap text-default"
        dir="ltr"
      >{{ row.original.phone }}</span>
    </template>
    <template #city-cell="{ row }">
      <span class="text-default">{{ row.original.area }}</span>
      <span class="block text-xs text-muted">{{ row.original.city }}</span>
    </template>
    <template #totalOrders-cell="{ row }">
      <span class="figure font-medium text-highlighted">{{ formatNumber(row.original.totalOrders) }}</span>
    </template>
    <template #lastOrderAt-cell="{ row }">
      <time
        v-if="row.original.lastOrderAt"
        :datetime="row.original.lastOrderAt"
        :title="formatDateTime(row.original.lastOrderAt)"
        class="figure whitespace-nowrap text-muted"
      >{{ formatShortRelativeTime(row.original.lastOrderAt) }}</time>
      <span
        v-else
        class="text-muted"
      >{{ $t('orders.noneYet') }}</span>
    </template>
  </UTable>

  <ul class="divide-y divide-(--ui-border-muted) md:hidden">
    <li
      v-for="customer in customers"
      :key="customer.id"
    >
      <NuxtLink
        :to="`/customers/${customer.id}`"
        class="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#fafaf7] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      >
        <span
          class="flex size-9 shrink-0 items-center justify-center rounded-md bg-ink-100 text-xs font-semibold text-ink-700"
          aria-hidden="true"
        >{{ getInitials(customer.shopName) }}</span>
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sm font-medium text-highlighted">{{ customer.shopName }}</span>
          <span class="block truncate text-xs text-muted">{{ customer.ownerName }} · {{ customer.area }}, {{ customer.city }}</span>
        </span>
        <span class="shrink-0 text-end">
          <span class="figure block text-sm font-medium text-highlighted">{{ translatePlural('units.order', customer.totalOrders) }}</span>
          <span class="figure block text-xs text-muted">{{ customer.lastOrderAt ? formatShortRelativeTime(customer.lastOrderAt) : $t('orders.noneYet') }}</span>
        </span>
      </NuxtLink>
    </li>
  </ul>
</template>
