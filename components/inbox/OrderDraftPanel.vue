<script setup lang="ts">
import { DRAFT_ITEM_ISSUES, DRAFT_STATUS_GUIDANCE } from '~/constants/inbox'
import type { OrderDraft, OrderDraftItem } from '~/types/inbox'

const props = defineProps<{
  draft: OrderDraft | null
  isLoading: boolean
}>()

const guidance = computed(() => (props.draft ? DRAFT_STATUS_GUIDANCE[props.draft.status] ?? null : null))
const issueCount = computed(() => props.draft?.items.filter(item => item.matchStatus !== 'matched').length ?? 0)

function getUnitLabel(item: OrderDraftItem): string {
  const isPlural = (item.quantity ?? 0) !== 1
  if (item.unit === 'carton') return isPlural ? 'cartons' : 'carton'
  if (item.unit === 'unit') return isPlural ? 'units' : 'unit'
  return ''
}

function getQuantityLine(item: OrderDraftItem): string {
  const quantity = item.quantity === null ? '?' : formatNumber(item.quantity)
  const unitPrice = item.unitPrice === null ? '' : ` × ${formatNumber(item.unitPrice)}`
  return `${quantity} ${getUnitLabel(item)}${unitPrice}`.trim()
}

function getIssueTextClass(item: OrderDraftItem): string {
  return DRAFT_ITEM_ISSUES[item.matchStatus]?.tone === 'attention' ? 'text-ochre-800' : 'text-brick-700'
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <div
      v-if="isLoading && !draft"
      class="space-y-3 p-4"
      aria-busy="true"
    >
      <USkeleton class="h-4 w-32" />
      <USkeleton class="h-16 w-full" />
      <USkeleton class="h-16 w-full" />
    </div>

    <EmptyState
      v-else-if="!draft"
      :title="$t('draft.noActive')"
      :description="$t('draft.noActiveHint')"
    />

    <template v-else>
      <div class="shrink-0 border-b border-default px-4 py-3">
        <div class="flex items-center gap-2">
          <span class="font-mono text-[13px] font-medium text-highlighted">{{ draft.orderNumber }}</span>
          <StatusBadge :status="draft.status" />
        </div>
        <p
          v-if="guidance"
          class="mt-1.5 text-xs text-muted"
        >
          {{ guidance }}
        </p>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto">
        <p class="eyebrow px-4 pt-3 pb-1">
          {{ $t('draft.itemsCount', { n: draft.items.length }) }}<template v-if="issueCount > 0">
            · {{ $t('draft.toResolve', { n: issueCount }) }}
          </template>
        </p>
        <ul class="divide-y divide-(--ui-border-muted)">
          <li
            v-for="(item, index) in draft.items"
            :key="`${item.requestedText}-${index}`"
            class="relative px-4 py-3"
          >
            <span
              v-if="DRAFT_ITEM_ISSUES[item.matchStatus]"
              class="absolute inset-y-0 start-0 w-0.5"
              :class="DRAFT_ITEM_ISSUES[item.matchStatus]!.tone === 'attention' ? 'bg-ochre-500' : 'bg-brick-500'"
              aria-hidden="true"
            />
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <p class="text-sm font-medium text-highlighted">
                  {{ item.productName ?? $t('draft.unmatched') }}
                  <span
                    v-if="item.packSize"
                    class="font-normal text-muted"
                  >{{ item.packSize }}</span>
                  <span
                    v-else
                    class="font-normal text-ochre-800"
                  >{{ $t('draft.sizeUnknown') }}</span>
                </p>
                <p class="figure mt-0.5 text-xs text-muted">
                  <span
                    v-if="item.sku"
                    class="font-mono"
                  >{{ item.sku }} · </span>{{ getQuantityLine(item) }}
                </p>
              </div>
              <p class="figure shrink-0 text-sm font-medium text-highlighted">
                <template v-if="item.lineTotal !== null">
                  {{ formatNumber(item.lineTotal) }}
                </template>
                <span
                  v-else
                  class="text-dimmed"
                  :aria-label="$t('common.notPricedYet')"
                >—</span>
              </p>
            </div>

            <p class="mt-1.5 text-xs text-muted">
              {{ $t('draft.said') }} <q
                class="text-default"
                dir="auto"
              >{{ item.requestedText }}</q>
            </p>

            <div
              v-if="DRAFT_ITEM_ISSUES[item.matchStatus]"
              class="mt-2 flex flex-wrap items-center gap-2"
            >
              <ToneChip
                :label="DRAFT_ITEM_ISSUES[item.matchStatus]!.label"
                :tone="DRAFT_ITEM_ISSUES[item.matchStatus]!.tone"
              />
              <span
                v-if="item.note"
                class="text-xs"
                :class="getIssueTextClass(item)"
              >{{ item.note }}</span>
            </div>
          </li>
        </ul>

        <div
          v-if="draft.clarificationQuestions.length > 0"
          class="border-t border-default px-4 py-3"
        >
          <p class="eyebrow mb-1.5">
            {{ $t('draft.openQuestions') }}
          </p>
          <ul class="space-y-1.5">
            <li
              v-for="question in draft.clarificationQuestions"
              :key="question"
              class="flex gap-2 text-sm text-default"
            >
              <span
                class="mt-[7px] size-1.5 shrink-0 rounded-full bg-ochre-500"
                aria-hidden="true"
              />
              {{ question }}
            </li>
          </ul>
        </div>
      </div>

      <div class="flex shrink-0 items-baseline justify-between border-t border-default bg-[#fafaf7] px-4 py-3">
        <span class="text-sm font-medium text-highlighted">{{ $t('orders.columns.totalPkr') }}</span>
        <span
          v-if="draft.total !== null"
          class="figure text-lg font-semibold text-highlighted"
        >{{ formatNumber(draft.total) }}</span>
        <span
          v-else
          class="text-sm text-muted"
        >{{ $t('draft.pendingClarification') }}</span>
      </div>
    </template>
  </div>
</template>
