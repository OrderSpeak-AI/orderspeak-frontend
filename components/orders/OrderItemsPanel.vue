<script setup lang="ts">
import type { Order } from '~/types/order'

defineProps<{
  order: Order
}>()

function formatQuantity(quantity: number, unit: 'unit' | 'carton'): string {
  if (unit === 'carton') return `${formatNumber(quantity)} ${quantity === 1 ? 'carton' : 'cartons'}`
  return `${formatNumber(quantity)} ${quantity === 1 ? 'unit' : 'units'}`
}

/** Price is per sale unit: a carton line is priced per carton. */
function getPriceUnit(unit: 'unit' | 'carton'): string {
  return unit === 'carton' ? '/ ctn' : '/ unit'
}
</script>

<template>
  <SectionPanel
    title="Items"
    :meta="`${order.items.length} ${order.items.length === 1 ? 'line' : 'lines'}`"
    is-flush
  >
    <EmptyState
      v-if="order.items.length === 0"
      title="No items yet"
      description="Items appear once the assistant has matched the retailer's request to the catalogue."
    />

    <template v-else>
      <table class="w-full text-sm">
        <thead class="bg-[#fafaf7] text-xs text-muted">
          <tr class="border-b border-default">
            <th
              scope="col"
              class="h-9 px-4 text-left font-medium"
            >
              Product
            </th>
            <th
              scope="col"
              class="hidden h-9 px-3 text-right font-medium sm:table-cell"
            >
              Quantity
            </th>
            <th
              scope="col"
              class="hidden h-9 px-3 text-right font-medium sm:table-cell"
            >
              Price
            </th>
            <th
              scope="col"
              class="h-9 px-4 text-right font-medium"
            >
              Amount
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-(--ui-border-muted)">
          <tr
            v-for="item in order.items"
            :key="item.id"
          >
            <td class="px-4 py-2.5">
              <p class="font-medium text-highlighted">
                {{ item.productName }} <span class="font-normal text-muted">{{ item.packSize }}</span>
              </p>
              <p class="mt-0.5 font-mono text-xs text-muted">
                {{ item.sku }}
              </p>
              <!-- Quantity and price collapse under the product name on phones. -->
              <p class="figure mt-0.5 text-xs text-muted sm:hidden">
                {{ formatQuantity(item.quantity, item.unit) }} × {{ formatNumber(item.unitPrice) }} {{ getPriceUnit(item.unit) }}
              </p>
            </td>
            <td class="figure hidden px-3 py-2.5 text-right whitespace-nowrap sm:table-cell">
              {{ formatQuantity(item.quantity, item.unit) }}
            </td>
            <td class="figure hidden px-3 py-2.5 text-right whitespace-nowrap text-muted sm:table-cell">
              {{ formatNumber(item.unitPrice) }} <span class="text-xs">{{ getPriceUnit(item.unit) }}</span>
            </td>
            <td class="figure px-4 py-2.5 text-right align-top font-medium text-highlighted sm:align-middle">
              {{ formatNumber(item.lineTotal) }}
            </td>
          </tr>
        </tbody>
      </table>

      <dl class="space-y-1 rounded-b-lg border-t border-default bg-[#fafaf7] px-4 py-3 text-sm">
        <div
          v-if="order.subtotal !== null && order.subtotal !== order.total"
          class="flex justify-between text-muted"
        >
          <dt>Subtotal</dt>
          <dd class="figure">
            {{ formatNumber(order.subtotal) }}
          </dd>
        </div>
        <div class="flex items-baseline justify-between">
          <dt class="font-medium text-highlighted">
            Total (PKR)
          </dt>
          <dd
            v-if="order.total !== null"
            class="figure text-lg font-semibold text-highlighted"
          >
            {{ formatNumber(order.total) }}
          </dd>
          <dd
            v-else
            class="text-muted"
          >
            Pending clarification
          </dd>
        </div>
      </dl>
    </template>
  </SectionPanel>
</template>
