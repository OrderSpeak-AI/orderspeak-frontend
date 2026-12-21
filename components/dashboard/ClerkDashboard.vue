<script setup lang="ts">
import { ORDER_STATUSES } from '~/constants/orderStatus'
import type { EntityId } from '~/types/api'
import type { DashboardStatCell } from '~/types/dashboard'
import type { OrderListParams } from '~/types/order'
import { toApiError } from '~/utils/apiError'

/**
 * Order desk: the order clerk's home. The PRD gives the clerk order review and exception
 * handling, so the page leads with retailer requests (previewed and answered in place on
 * wide screens) and confirmed orders waiting to be fulfilled.
 */
const { t } = useI18n()
const WORKLIST_SIZE = 5

const { summary, conversations } = useDashboard()

const readyToFulfilParams = ref<OrderListParams>({ status: ORDER_STATUSES.Confirmed, page: 1, pageSize: WORKLIST_SIZE })
const awaitingRetailerParams = ref<OrderListParams>({ status: ORDER_STATUSES.Ready, page: 1, pageSize: 1 })
const readyToFulfil = useOrders(readyToFulfilParams, 'dashboard:ready-to-fulfil')
const awaitingRetailer = useOrders(awaitingRetailerParams, 'dashboard:awaiting-retailer')

const isWide = useWideLayout()
const requestList = useTemplateRef('requestList')
const selectedId = ref<EntityId | null>(null)

// Keep a valid selection: default to the top of the queue, and move on if the request leaves it.
watchEffect(() => {
  const queue = requestList.value?.queue ?? []
  if (!queue.some(conversation => conversation.id === selectedId.value)) {
    selectedId.value = queue[0]?.id ?? null
  }
})

const selectedConversation = computed(() =>
  conversations.data.value?.find(conversation => conversation.id === selectedId.value) ?? null,
)

function selectConversation(id: EntityId) {
  selectedId.value = id
}

function formatCount(value: number | null | undefined): string | null {
  return value === null || value === undefined ? null : formatNumber(value)
}

const unreadCount = computed(() =>
  conversations.data.value?.reduce((sum, conversation) => sum + conversation.unreadCount, 0) ?? null,
)

const statCells = computed<DashboardStatCell[]>(() => {
  const needsClarification = summary.data.value?.needsClarificationCount ?? null
  return [
    {
      label: t('dashboard.clerk.needsClarification'),
      value: formatCount(needsClarification),
      needsAttention: (needsClarification ?? 0) > 0,
      to: '/inbox',
    },
    { label: t('dashboard.clerk.unreadMessages'), value: formatCount(unreadCount.value), to: '/inbox' },
    {
      label: t('dashboard.clerk.awaitingRetailer'),
      value: formatCount(awaitingRetailer.data.value?.total),
      to: { path: '/orders', query: { status: ORDER_STATUSES.Ready } },
    },
    {
      label: t('dashboard.clerk.readyToFulfil'),
      value: formatCount(readyToFulfil.data.value?.total),
      to: { path: '/orders', query: { status: ORDER_STATUSES.Confirmed } },
    },
  ]
})

const isRefreshing = computed(() =>
  [summary, conversations, readyToFulfil, awaitingRetailer].some(query => query.status.value === 'pending'),
)

async function refreshAll() {
  await Promise.all([summary.refresh(), conversations.refresh(), readyToFulfil.refresh(), awaitingRetailer.refresh()])
}

function getErrorMessage(error: Ref<unknown>): string | null {
  return error.value ? toApiError(error.value).message : null
}
</script>

<template>
  <AppPage :title="$t('dashboard.clerk.title')">
    <template #actions>
      <UButton
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-refresh-cw"
        :label="$t('common.refresh')"
        :loading="isRefreshing"
        @click="refreshAll"
      />
      <UButton
        to="/inbox"
        size="sm"
        trailing-icon="i-lucide-arrow-up-right"
        :label="$t('dashboard.clerk.openInbox')"
        class="hidden sm:inline-flex"
      />
    </template>

    <div class="space-y-4">
      <DashboardStats
        data-tour="dashboard-stats"
        :label="$t('dashboard.clerk.figures')"
        :cells="statCells"
      />

      <div class="grid items-start gap-4 xl:grid-cols-12">
        <div class="min-w-0 space-y-4 xl:col-span-7">
          <RequestList
            ref="requestList"
            data-tour="dashboard-requests"
            :is-wide="isWide"
            :conversations="conversations.data.value ?? null"
            :selected-id="selectedId"
            :is-loading="conversations.status.value === 'pending'"
            :error-message="getErrorMessage(conversations.error)"
            @select="selectConversation"
            @retry="conversations.refresh()"
          />

          <OrderWorklist
            :title="$t('dashboard.clerk.readyToFulfil')"
            :orders="readyToFulfil.data.value?.items ?? null"
            :total="readyToFulfil.data.value?.total ?? null"
            :is-loading="readyToFulfil.status.value === 'pending'"
            :error-message="getErrorMessage(readyToFulfil.error)"
            :empty-title="$t('dashboard.clerk.nothingToFulfil')"
            :empty-description="$t('dashboard.clerk.nothingToFulfilHint')"
            :view-all-to="{ path: '/orders', query: { status: ORDER_STATUSES.Confirmed } }"
            @retry="readyToFulfil.refresh()"
          />
        </div>

        <!-- Request preview: wide screens only; narrow screens open the Inbox instead -->
        <div
          v-if="isWide"
          class="min-w-0 xl:col-span-5"
        >
          <RequestPreview
            v-if="selectedConversation"
            :key="selectedConversation.id"
            :conversation="selectedConversation"
            @replied="conversations.refresh()"
          />
          <SectionPanel
            v-else
            :title="$t('dashboard.clerk.request')"
          >
            <EmptyState
              :title="$t('dashboard.clerk.noRequestSelected')"
              :description="$t('dashboard.clerk.noRequestSelectedHint')"
            />
          </SectionPanel>
        </div>
      </div>
    </div>
  </AppPage>
</template>
