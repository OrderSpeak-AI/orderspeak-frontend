<script setup lang="ts">
import {
  AWAITING_RETAILER_STATUSES,
  CANCELLABLE_STATUSES,
  FULFILLABLE_STATUSES,
  ORDER_STATUS_META,
  ORDER_STATUSES,
  STATUS_TONE_CLASSES,
} from '~/constants/orderStatus'
import { PERMISSIONS } from '~/constants/roles'
import { toApiError } from '~/utils/apiError'

const { t } = useI18n()
const route = useRoute()
const toast = useToast()
const { can } = usePermissions()
const { confirm } = useConfirmDialog()

const orderId = computed(() => String(route.params.id))
const {
  order,
  customer,
  status,
  error,
  refresh,
  pendingAction,
  isDownloadingInvoice,
  fulfil,
  cancel,
  downloadInvoice,
} = useOrderDetail(orderId)

// useAsyncData keeps the previous order while the next one loads; never show it under a new id.
const currentOrder = computed(() => (order.value?.id === orderId.value ? order.value : null))
const isNotFound = computed(() => error.value && toApiError(error.value).status === 404)

const pageTitle = computed(() => (currentOrder.value ? t('orders.detailTitle', { number: currentOrder.value.orderNumber }) : t('orders.columns.order')))
useHead({ title: () => `${pageTitle.value} · ${t('brand.name')}` })

const statusMeta = computed(() => (currentOrder.value ? ORDER_STATUS_META[currentOrder.value.status] : null))
const statusMarkerClass = computed(() => (statusMeta.value ? STATUS_TONE_CLASSES[statusMeta.value.tone].marker : ''))
const isAwaitingRetailer = computed(() => Boolean(currentOrder.value && AWAITING_RETAILER_STATUSES.includes(currentOrder.value.status)))
const canFulfil = computed(() => Boolean(
  currentOrder.value && can(PERMISSIONS.OrdersFulfil) && FULFILLABLE_STATUSES.includes(currentOrder.value.status),
))
const canCancel = computed(() => Boolean(
  currentOrder.value && can(PERMISSIONS.OrdersCancel) && CANCELLABLE_STATUSES.includes(currentOrder.value.status),
))
const isBusy = computed(() => pendingAction.value !== null)

async function handleFulfil() {
  const target = currentOrder.value
  if (!target) return
  const isConfirmed = await confirm({
    title: t('orders.fulfilConfirmTitle', { number: target.orderNumber }),
    description: t('orders.fulfilConfirmDescription', { customer: target.customerName }),
    confirmLabel: t('orders.markFulfilled'),
  })
  if (!isConfirmed) return
  try {
    await fulfil()
    toast.add({ title: `${target.orderNumber} marked as fulfilled`, color: 'success', icon: 'i-lucide-circle-check' })
  }
  catch (actionError) {
    toast.add({ title: t('orders.updateFailed'), description: toApiError(actionError).message, color: 'error' })
  }
}

async function handleCancel() {
  const target = currentOrder.value
  if (!target) return
  const releasesStock = target.status === ORDER_STATUSES.Confirmed
  const isConfirmed = await confirm({
    title: t('orders.cancelConfirmTitle', { number: target.orderNumber }),
    description: releasesStock ? t('orders.cancelReleasesStock') : t('orders.cancelBeforeConfirm'),
    confirmLabel: t('orders.cancelOrder'),
    cancelLabel: t('orders.keepOrder'),
    isDestructive: true,
  })
  if (!isConfirmed) return
  try {
    await cancel()
    toast.add({ title: `${target.orderNumber} cancelled`, icon: 'i-lucide-ban' })
  }
  catch (actionError) {
    toast.add({ title: t('orders.cancelFailed'), description: toApiError(actionError).message, color: 'error' })
  }
}

async function handleInvoiceDownload() {
  try {
    await downloadInvoice()
  }
  catch (downloadError) {
    toast.add({ title: t('orders.invoiceFailed'), description: toApiError(downloadError).message, color: 'error' })
  }
}
</script>

<template>
  <AppPage
    :title="pageTitle"
    back-to="/orders"
    :back-label="$t('orders.backToOrders')"
  >
    <SectionPanel
      v-if="isNotFound"
      :title="$t('orders.columns.order')"
    >
      <EmptyState
        :title="$t('orders.notFound')"
        :description="$t('inbox.notFoundHint')"
      >
        <template #actions>
          <UButton
            to="/orders"
            size="sm"
            color="neutral"
            variant="outline"
            :label="$t('orders.all')"
          />
        </template>
      </EmptyState>
    </SectionPanel>

    <SectionPanel
      v-else-if="error && !currentOrder"
      :title="$t('orders.columns.order')"
    >
      <ErrorState
        :message="error.message"
        :is-retrying="status === 'pending'"
        @retry="refresh()"
      />
    </SectionPanel>

    <div
      v-else-if="!currentOrder"
      class="space-y-4"
      aria-busy="true"
    >
      <USkeleton class="h-28 w-full" />
      <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <USkeleton class="h-64" />
        <USkeleton class="h-64" />
      </div>
    </div>

    <div
      v-else
      class="space-y-4"
    >
      <!-- Summary and actions -->
      <section
        class="rounded-lg border border-default bg-default"
        :aria-label="$t('orders.summary')"
      >
        <div class="flex flex-col gap-4 p-4 md:flex-row md:items-start">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <StatusBadge :status="currentOrder.status" />
              <span class="text-sm text-muted">{{ statusMeta?.description }}</span>
            </div>
            <dl class="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:gap-x-10">
              <div class="min-w-0">
                <dt class="eyebrow">
                  {{ $t('orders.columns.retailer') }}
                </dt>
                <dd class="mt-0.5 truncate text-sm font-medium text-highlighted">
                  {{ currentOrder.customerName }}
                </dd>
              </div>
              <div>
                <dt class="eyebrow">
                  {{ $t('orders.columns.placed') }}
                </dt>
                <dd class="figure mt-0.5 text-sm whitespace-nowrap text-highlighted">
                  {{ formatDateTime(currentOrder.createdAt) }}
                </dd>
              </div>
              <div>
                <dt class="eyebrow">
                  {{ $t('orders.columns.items') }}
                </dt>
                <dd class="figure mt-0.5 text-sm text-highlighted">
                  {{ currentOrder.items.length }}
                </dd>
              </div>
              <div>
                <dt class="eyebrow">
                  {{ $t('orders.columns.totalPkr') }}
                </dt>
                <dd
                  v-if="currentOrder.total !== null"
                  class="figure mt-0.5 text-sm font-semibold text-highlighted"
                >
                  {{ formatNumber(currentOrder.total) }}
                </dd>
                <dd
                  v-else
                  class="mt-0.5 text-sm text-muted"
                >
                  {{ $t('orders.pending') }}
                </dd>
              </div>
            </dl>
          </div>

          <div class="flex flex-wrap gap-2 md:justify-end">
            <UButton
              v-if="currentOrder.hasInvoice"
              color="neutral"
              variant="outline"
              icon="i-lucide-download"
              :label="$t('orders.invoicePdf')"
              :loading="isDownloadingInvoice"
              @click="handleInvoiceDownload"
            />
            <UButton
              v-if="isAwaitingRetailer && currentOrder.conversationId"
              :to="{ path: '/inbox', query: { conversation: currentOrder.conversationId } }"
              color="neutral"
              variant="outline"
              icon="i-lucide-messages-square"
              :label="$t('orders.openConversation')"
            />
            <UButton
              v-if="canFulfil"
              icon="i-lucide-truck"
              :label="$t('orders.markFulfilled')"
              :loading="pendingAction === 'fulfil'"
              :disabled="isBusy"
              @click="handleFulfil"
            />
            <UButton
              v-if="canCancel"
              color="error"
              variant="ghost"
              :label="$t('orders.cancelOrder')"
              :loading="pendingAction === 'cancel'"
              :disabled="isBusy"
              @click="handleCancel"
            />
          </div>
        </div>

        <p
          v-if="isAwaitingRetailer"
          class="flex items-start gap-2 border-t border-default bg-steel-50 px-4 py-2.5 text-[13px] text-steel-700"
        >
          <UIcon
            name="i-lucide-info"
            class="mt-0.5 size-4 shrink-0"
          />
          {{ $t('orders.onlyRetailerConfirms') }}
        </p>
      </section>

      <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <OrderItemsPanel :order="currentOrder" />

        <div class="space-y-4">
          <SectionPanel :title="$t('orders.columns.retailer')">
            <p class="text-sm font-medium text-highlighted">
              {{ currentOrder.customerName }}
            </p>
            <dl
              v-if="customer"
              class="mt-2 space-y-1 text-sm text-muted"
            >
              <div class="flex gap-2">
                <dt class="sr-only">
                  {{ $t('customers.owner') }}
                </dt>
                <UIcon
                  name="i-lucide-user"
                  class="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <dd>{{ customer.ownerName }}</dd>
              </div>
              <div class="flex gap-2">
                <dt class="sr-only">
                  {{ $t('customers.phone') }}
                </dt>
                <UIcon
                  name="i-lucide-phone"
                  class="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <dd class="figure">
                  <a
                    :href="`tel:${customer.phone}`"
                    class="hover:text-highlighted hover:underline"
                  >{{ customer.phone }}</a>
                </dd>
              </div>
              <div class="flex gap-2">
                <dt class="sr-only">
                  {{ $t('customers.location') }}
                </dt>
                <UIcon
                  name="i-lucide-map-pin"
                  class="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <dd>{{ customer.area }}, {{ customer.city }}</dd>
              </div>
            </dl>
            <UButton
              :to="`/customers/${currentOrder.customerId}`"
              class="mt-3 -ms-2.5"
              size="sm"
              color="neutral"
              variant="ghost"
              trailing-icon="i-lucide-arrow-right"
              :label="$t('orders.retailerProfile')"
            />
          </SectionPanel>

          <SectionPanel :title="$t('orders.timeline')">
            <ol class="space-y-3 text-sm">
              <li class="flex gap-3">
                <span
                  class="mt-1.5 size-2 shrink-0 rounded-full bg-ink-400"
                  aria-hidden="true"
                />
                <div>
                  <p class="text-highlighted">
                    {{ $t('orders.draftedFromMessage') }}
                  </p>
                  <p class="figure text-xs text-muted">
                    {{ formatDateTime(currentOrder.createdAt) }}
                  </p>
                </div>
              </li>
              <li
                v-if="currentOrder.confirmedAt"
                class="flex gap-3"
              >
                <span
                  class="mt-1.5 size-2 shrink-0 rounded-full bg-petrol-500"
                  aria-hidden="true"
                />
                <div>
                  <p class="text-highlighted">
                    {{ $t('orders.confirmedByRetailer') }}
                  </p>
                  <p class="figure text-xs text-muted">
                    {{ formatDateTime(currentOrder.confirmedAt) }}
                  </p>
                </div>
              </li>
              <li
                v-if="currentOrder.updatedAt !== currentOrder.createdAt && currentOrder.updatedAt !== currentOrder.confirmedAt"
                class="flex gap-3"
              >
                <span
                  class="mt-1.5 size-2 shrink-0 rounded-full"
                  :class="statusMarkerClass"
                  aria-hidden="true"
                />
                <div>
                  <p class="text-highlighted">
                    {{ $t('orders.lastUpdated', { status: statusMeta?.label }) }}
                  </p>
                  <p class="figure text-xs text-muted">
                    {{ formatDateTime(currentOrder.updatedAt) }}
                  </p>
                </div>
              </li>
            </ol>
          </SectionPanel>
        </div>
      </div>
    </div>
  </AppPage>
</template>
