<script setup lang="ts">
import type { OrderListParams } from '~/types/order'
import { toApiError } from '~/utils/apiError'

const { t } = useI18n()
const HISTORY_PAGE_SIZE = 10
const SKELETON_ROW_COUNT = 5

const route = useRoute()
const customerId = computed(() => String(route.params.id))

const { data: customer, status, error, refresh, conversation } = useCustomerDetail(customerId)

// useAsyncData keeps the previous retailer while the next one loads; never show it under a new id.
const currentCustomer = computed(() => (customer.value?.id === customerId.value ? customer.value : null))
const isNotFound = computed(() => error.value && toApiError(error.value).status === 404)

const pageTitle = computed(() => currentCustomer.value?.shopName ?? t('orders.columns.retailer'))
useHead({ title: () => `${pageTitle.value} · ${t('brand.name')}` })

// Order history
const historyPage = ref(1)
watch(customerId, () => {
  historyPage.value = 1
})

const historyParams = computed<OrderListParams>(() => ({
  customerId: customerId.value,
  page: historyPage.value,
  pageSize: HISTORY_PAGE_SIZE,
}))

const {
  data: history,
  status: historyStatus,
  error: historyError,
  refresh: refreshHistory,
} = useOrders(historyParams, 'customers:order-history')

const currentHistory = computed(() => {
  // Guard against showing another retailer's orders while the next page loads.
  const items = history.value?.items ?? []
  return items.every(order => order.customerId === customerId.value) ? history.value : null
})
const isHistoryLoading = computed(() => historyStatus.value === 'pending')

const historyMeta = computed(() => {
  if (!currentHistory.value) return undefined
  const { page, pageSize, total, items } = currentHistory.value
  if (total === 0) return undefined
  const firstIndex = (page - 1) * pageSize + 1
  return translate('common.range', { start: formatNumber(firstIndex), end: formatNumber(firstIndex + items.length - 1), total: formatNumber(total) })
})
</script>

<template>
  <AppPage
    :title="pageTitle"
    back-to="/customers"
    :back-label="$t('customers.back')"
  >
    <SectionPanel
      v-if="isNotFound"
      :title="$t('orders.columns.retailer')"
    >
      <EmptyState
        :title="$t('customers.notFound')"
        :description="$t('inbox.notFoundHint')"
      >
        <template #actions>
          <UButton
            to="/customers"
            size="sm"
            color="neutral"
            variant="outline"
            :label="$t('customers.all')"
          />
        </template>
      </EmptyState>
    </SectionPanel>

    <SectionPanel
      v-else-if="error && !currentCustomer"
      :title="$t('orders.columns.retailer')"
    >
      <ErrorState
        :message="error.message"
        :is-retrying="status === 'pending'"
        @retry="refresh()"
      />
    </SectionPanel>

    <div
      v-else
      class="grid items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]"
    >
      <!-- Profile -->
      <section
        class="rounded-lg border border-default bg-default"
        :aria-label="$t('customers.details')"
      >
        <div
          v-if="!currentCustomer"
          class="space-y-3 p-4"
          aria-busy="true"
        >
          <USkeleton class="size-10" />
          <USkeleton class="h-4 w-40" />
          <USkeleton class="h-3 w-32" />
          <USkeleton class="h-3 w-36" />
        </div>

        <template v-else>
          <div class="flex items-center gap-3 p-4">
            <span
              class="flex size-10 shrink-0 items-center justify-center rounded-md bg-petrol-50 text-sm font-semibold text-petrol-600"
              aria-hidden="true"
            >{{ getInitials(currentCustomer.shopName) }}</span>
            <div class="min-w-0">
              <p class="truncate font-semibold text-highlighted">
                {{ currentCustomer.shopName }}
              </p>
              <p class="truncate text-sm text-muted">
                {{ currentCustomer.ownerName }}
              </p>
            </div>
          </div>

          <dl class="space-y-2 border-t border-default px-4 py-3 text-sm">
            <div class="flex gap-2.5">
              <dt>
                <UIcon
                  name="i-lucide-phone"
                  class="mt-0.5 size-4 text-muted"
                />
                <span class="sr-only">{{ $t('customers.phone') }}</span>
              </dt>
              <dd class="figure">
                <a
                  :href="`tel:${currentCustomer.phone.replace(/\s+/g, '')}`"
                  class="text-highlighted hover:underline"
                  dir="ltr"
                >{{ currentCustomer.phone }}</a>
              </dd>
            </div>
            <div class="flex gap-2.5">
              <dt>
                <UIcon
                  name="i-lucide-map-pin"
                  class="mt-0.5 size-4 text-muted"
                />
                <span class="sr-only">{{ $t('customers.location') }}</span>
              </dt>
              <dd class="text-default">
                {{ currentCustomer.area }}, {{ currentCustomer.city }}
              </dd>
            </div>
          </dl>

          <dl class="grid grid-cols-2 divide-x divide-default border-t border-default">
            <div class="px-4 py-3">
              <dt class="eyebrow">
                {{ $t('nav.orders.label') }}
              </dt>
              <dd class="figure mt-0.5 text-xl font-semibold text-highlighted">
                {{ formatNumber(currentCustomer.totalOrders) }}
              </dd>
            </div>
            <div class="px-4 py-3">
              <dt class="eyebrow">
                {{ $t('customers.lastOrder') }}
              </dt>
              <dd
                v-if="currentCustomer.lastOrderAt"
                class="mt-1 text-sm text-highlighted"
              >
                <time
                  :datetime="currentCustomer.lastOrderAt"
                  :title="formatDateTime(currentCustomer.lastOrderAt)"
                  class="figure"
                >{{ formatShortRelativeTime(currentCustomer.lastOrderAt) }}</time>
              </dd>
              <dd
                v-else
                class="mt-1 text-sm text-muted"
              >
                {{ $t('customers.noneYetShort') }}
              </dd>
            </div>
          </dl>

          <div
            v-if="conversation"
            class="border-t border-default p-3"
          >
            <UButton
              :to="{ path: '/inbox', query: { conversation: conversation.id } }"
              block
              color="neutral"
              variant="outline"
              icon="i-lucide-messages-square"
              :label="$t('orders.openConversation')"
            />
          </div>
        </template>
      </section>

      <!-- Order history -->
      <div>
        <SectionPanel
          :title="$t('customers.orderHistory')"
          :meta="historyMeta"
          is-flush
        >
          <template #actions>
            <UButton
              :to="{ path: '/orders', query: { customer: customerId } }"
              size="xs"
              color="neutral"
              variant="ghost"
              trailing-icon="i-lucide-arrow-right"
              :label="$t('customers.filterInOrders')"
            />
          </template>

          <ErrorState
            v-if="historyError && !currentHistory"
            :message="historyError.message"
            :is-retrying="isHistoryLoading"
            @retry="refreshHistory()"
          />

          <ul
            v-else-if="!currentHistory"
            aria-busy="true"
            class="divide-y divide-(--ui-border-muted)"
          >
            <li
              v-for="index in SKELETON_ROW_COUNT"
              :key="index"
              class="flex items-center gap-6 px-4 py-3"
            >
              <USkeleton class="h-3.5 w-16" />
              <USkeleton class="h-4 w-24" />
              <USkeleton class="ms-auto h-3.5 w-16" />
            </li>
          </ul>

          <EmptyState
            v-else-if="currentHistory.items.length === 0"
            :title="$t('orders.noneYet')"
            :description="$t('customers.noOrdersHint')"
          />

          <div
            v-else
            class="transition-opacity"
            :class="isHistoryLoading && 'opacity-60'"
            :aria-busy="isHistoryLoading"
          >
            <OrdersTable
              :orders="currentHistory.items"
              is-customer-hidden
            />
          </div>
        </SectionPanel>

        <div
          v-if="currentHistory && currentHistory.total > HISTORY_PAGE_SIZE"
          class="mt-3 flex justify-center md:justify-end"
        >
          <UPagination
            v-model:page="historyPage"
            :total="currentHistory.total"
            :items-per-page="HISTORY_PAGE_SIZE"
            :sibling-count="1"
            size="sm"
          />
        </div>
      </div>
    </div>
  </AppPage>
</template>
