import type { DraftItemMatchStatus, MessageProcessingStatus, MessageSender } from '~/types/inbox'
import type { OrderStatus } from '~/types/order'
import type { StatusTone } from './orderStatus'

/** Builds a label map whose values are translated when read. */
function translatedLabels<K extends string>(prefix: string, keys: readonly K[]): Readonly<Record<K, string>> {
  const labels = {} as Record<K, string>
  for (const key of keys) {
    Object.defineProperty(labels, key, { enumerable: true, get: () => translate(`${prefix}.${key}`) })
  }
  return labels
}

export const SENDER_LABELS = translatedLabels<MessageSender>('inbox.sender', ['retailer', 'assistant', 'staff'])

/** Shown while the backend pipeline is still working on a message. */
export const PROCESSING_STATUS_LABELS = translatedLabels<Exclude<MessageProcessingStatus, 'completed'>>(
  'inbox.processing',
  ['received', 'transcribing', 'extracting', 'failed'],
)

export const DRAFT_STATUS_GUIDANCE: Partial<Record<OrderStatus, string>> = translatedLabels<OrderStatus>(
  'inbox.draftGuidance',
  ['draft', 'needs_clarification', 'ready', 'confirmed', 'fulfilled', 'cancelled'],
)

interface MatchStatusMeta {
  readonly label: string
  readonly tone: StatusTone
}

function defineIssue(status: DraftItemMatchStatus, tone: StatusTone): MatchStatusMeta {
  return {
    get label() {
      return translate(`inbox.itemIssue.${status}`)
    },
    tone,
  }
}

/** Matched items need no indicator; only exceptions are labelled. */
export const DRAFT_ITEM_ISSUES: Partial<Record<DraftItemMatchStatus, MatchStatusMeta>> = {
  ambiguous: defineIssue('ambiguous', 'attention'),
  not_found: defineIssue('not_found', 'danger'),
  insufficient_stock: defineIssue('insufficient_stock', 'danger'),
}

export type ConversationFilter = 'all' | 'needs_clarification' | 'ready' | 'unread'

export const CONVERSATION_FILTERS: ReadonlyArray<{ readonly value: ConversationFilter, readonly label: string }> = (
  ['all', 'needs_clarification', 'ready', 'unread'] as const
).map(value => ({ value, get label() { return translate(`inbox.filter.${value}`) } }))
