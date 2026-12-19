<script setup lang="ts">
const { summary, conversations, isRefreshing, refreshAll } = useDashboard()

const summaryData = computed(() => summary.data.value ?? null)
const isSummaryLoading = computed(() => summary.status.value === 'pending')
const isQueueLoading = computed(() => conversations.status.value === 'pending')
const queueErrorMessage = computed(() => conversations.error.value?.message ?? null)
const summaryErrorMessage = computed(() => summary.error.value?.message ?? null)
const orderActivity = computed(() => summaryData.value?.orderActivity ?? [])
</script>

<template>
  <AppPage title="Dashboard">
    <template #actions>
      <UButton
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-refresh-cw"
        label="Refresh"
        :loading="isRefreshing"
        @click="refreshAll"
      />
    </template>

    <div class="space-y-4">
      <SectionPanel
        v-if="summaryErrorMessage"
        title="Overview"
      >
        <ErrorState
          :message="summaryErrorMessage"
          :is-retrying="isSummaryLoading"
          @retry="summary.refresh()"
        />
      </SectionPanel>

      <DashboardStats
        v-else
        :summary="summaryData"
        :is-loading="isSummaryLoading"
      />

      <div class="grid items-start gap-4 xl:grid-cols-12">
        <!-- Primary column: what needs action now -->
        <div class="min-w-0 space-y-4 xl:col-span-8">
          <IncomingQueue
            :conversations="conversations.data.value ?? null"
            :is-loading="isQueueLoading"
            :error-message="queueErrorMessage"
            @retry="conversations.refresh()"
          />
          <RecentOrdersTable
            v-if="!summaryErrorMessage"
            :orders="summaryData?.recentOrders ?? []"
            :is-loading="isSummaryLoading"
          />
        </div>

        <!-- Secondary column: context -->
        <div
          v-if="!summaryErrorMessage"
          class="grid min-w-0 items-start gap-4 md:grid-cols-2 xl:col-span-4 xl:grid-cols-1"
        >
          <OrderActivityChart
            v-if="orderActivity.length > 0"
            :points="orderActivity"
          />
          <LowStockList
            :products="summaryData?.lowStockProducts ?? []"
            :is-loading="isSummaryLoading"
          />
        </div>
      </div>
    </div>
  </AppPage>
</template>
