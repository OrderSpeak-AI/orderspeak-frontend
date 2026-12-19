import type { DraftItemMatchStatus, MessageProcessingStatus, MessageSender } from '~/types/inbox'
import type { OrderStatus } from '~/types/order'
import type { StatusTone } from './orderStatus'

export const SENDER_LABELS: Record<MessageSender, string> = {
  retailer: 'Retailer',
  assistant: 'Assistant',
  staff: 'Staff',
}

/** Shown while the backend pipeline is still working on a message. */
export const PROCESSING_STATUS_LABELS: Record<Exclude<MessageProcessingStatus, 'completed'>, string> = {
  received: 'Received, waiting to process…',
  transcribing: 'Transcribing voice note…',
  extracting: 'Reading order details…',
  failed: 'Could not process this message',
}

export const DRAFT_STATUS_GUIDANCE: Partial<Record<OrderStatus, string>> = {
  draft: 'The assistant is still reading this request.',
  needs_clarification: 'Waiting for the retailer to answer the open questions.',
  ready: 'Summary sent for approval. Only the retailer can confirm this order.',
  confirmed: 'Confirmed by the retailer. Stock is reserved.',
  fulfilled: 'Delivered to the retailer.',
  cancelled: 'This order was cancelled.',
}

interface MatchStatusMeta {
  label: string
  tone: StatusTone
}

/** Matched items need no indicator; only exceptions are labelled. */
export const DRAFT_ITEM_ISSUES: Partial<Record<DraftItemMatchStatus, MatchStatusMeta>> = {
  ambiguous: { label: 'Needs choice', tone: 'attention' },
  not_found: { label: 'Not in catalogue', tone: 'danger' },
  insufficient_stock: { label: 'Insufficient stock', tone: 'danger' },
}

export type ConversationFilter = 'all' | 'needs_clarification' | 'ready' | 'unread'

export const CONVERSATION_FILTERS: Array<{ value: ConversationFilter, label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'needs_clarification', label: 'Clarify' },
  { value: 'ready', label: 'Awaiting' },
  { value: 'unread', label: 'Unread' },
]
