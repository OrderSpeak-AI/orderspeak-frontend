import type { EntityId, IsoDateTime } from './api'
import type { OrderStatus } from './order'

/** PROVISIONAL: the message/draft model must be confirmed with the backend team. */

export type MessageSender = 'retailer' | 'assistant' | 'staff'

export type MessageType = 'text' | 'voice'

export type MessageProcessingStatus
  = | 'received'
    | 'transcribing'
    | 'extracting'
    | 'completed'
    | 'failed'

export interface Message {
  id: EntityId
  conversationId: EntityId
  sender: MessageSender
  type: MessageType
  text: string | null
  audioUrl: string | null
  audioDurationSeconds: number | null
  transcript: string | null
  processingStatus: MessageProcessingStatus
  createdAt: IsoDateTime
  /** Changes when processing advances (e.g. transcript added); drives incremental sync */
  updatedAt: IsoDateTime
}

export interface MessageListParams {
  /** Return only messages created or updated after this timestamp */
  since?: IsoDateTime
}

export interface StaffReplyPayload {
  text: string
}

export type DraftItemMatchStatus = 'matched' | 'ambiguous' | 'not_found' | 'insufficient_stock'

export interface OrderDraftItem {
  /** Text as the retailer said it, e.g. "10 cartons Olpers" */
  requestedText: string
  productId: EntityId | null
  sku: string | null
  productName: string | null
  packSize: string | null
  quantity: number | null
  unit: 'unit' | 'carton' | null
  unitPrice: number | null
  lineTotal: number | null
  matchStatus: DraftItemMatchStatus
  note: string | null
}

export interface OrderDraft {
  orderId: EntityId
  orderNumber: string
  status: OrderStatus
  items: OrderDraftItem[]
  total: number | null
  clarificationQuestions: string[]
  updatedAt: IsoDateTime
}

export interface ConversationActiveOrder {
  orderId: EntityId
  orderNumber: string
  itemCount: number
  /** Null until the backend has priced the draft */
  total: number | null
}

export interface ConversationVoiceNote {
  messageId: EntityId
  audioUrl: string | null
  durationSeconds: number | null
}

/**
 * PROVISIONAL: `activeOrder`, `pendingQuestion` and `latestVoiceNote` let list views
 * show actionable context without loading each thread. Requested from the backend team.
 */
export interface Conversation {
  id: EntityId
  customerId: EntityId
  customerName: string
  lastMessagePreview: string
  lastMessageAt: IsoDateTime
  unreadCount: number
  activeDraftStatus: OrderStatus | null
  activeOrder: ConversationActiveOrder | null
  /** Open clarification question for the retailer, if any */
  pendingQuestion: string | null
  /** Most recent voice note from the retailer, if any */
  latestVoiceNote: ConversationVoiceNote | null
}
