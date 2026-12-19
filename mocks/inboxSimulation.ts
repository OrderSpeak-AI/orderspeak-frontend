/**
 * Mock-only behaviour that stands in for the backend's AI pipeline so the Inbox's
 * polling, processing states and draft updates can be demoed without FastAPI.
 * None of this logic belongs in the real frontend.
 */
import type { Conversation, Message, MessageSender, OrderDraft, OrderDraftItem } from '~/types/inbox'
import type { Order } from '~/types/order'
import { ApiError } from '~/utils/apiError'
import { mockDb } from './db'
import { MOCK_VOICE_NOTE_URL } from './fixtures/conversations'

const pkrFormatter = new Intl.NumberFormat('en-PK')

let messageSequence = 0

function nowIso(): string {
  return new Date().toISOString()
}

function later(delayMs: number, action: () => void) {
  setTimeout(action, delayMs)
}

function findConversation(conversationId: string): Conversation {
  const conversation = mockDb.conversations.find(item => item.id === conversationId)
  if (!conversation) throw new ApiError('Conversation not found.', 404, 'not_found')
  return conversation
}

function appendMessage(conversationId: string, fields: Partial<Message> & { sender: MessageSender }): Message {
  messageSequence += 1
  const timestamp = nowIso()
  const message: Message = {
    id: `${conversationId}_live_${messageSequence}`,
    conversationId,
    type: 'text',
    text: null,
    audioUrl: null,
    audioDurationSeconds: null,
    transcript: null,
    processingStatus: 'completed',
    createdAt: timestamp,
    updatedAt: timestamp,
    ...fields,
  }
  mockDb.messages.push(message)

  const conversation = findConversation(conversationId)
  conversation.lastMessageAt = message.createdAt
  conversation.lastMessagePreview = message.text ?? message.transcript ?? 'Voice note'
  if (message.sender === 'retailer') conversation.unreadCount += 1
  return message
}

function updateMessage(messageId: string, fields: Partial<Message>) {
  const message = mockDb.messages.find(item => item.id === messageId)
  if (!message) return
  Object.assign(message, fields, { updatedAt: nowIso() })
  const conversation = findConversation(message.conversationId)
  if (conversation.lastMessageAt === message.createdAt && message.transcript) {
    conversation.lastMessagePreview = message.transcript
  }
}

function applyDraft(conversationId: string, draft: OrderDraft) {
  mockDb.drafts[conversationId] = draft
  const conversation = findConversation(conversationId)
  conversation.activeDraftStatus = draft.status
  conversation.pendingQuestion = draft.clarificationQuestions[0] ?? null
  conversation.activeOrder = {
    orderId: draft.orderId,
    orderNumber: draft.orderNumber,
    itemCount: draft.items.length,
    total: draft.total,
  }

  const order = mockDb.orders.find(item => item.id === draft.orderId)
  if (!order) return
  order.status = draft.status
  order.total = draft.total
  order.subtotal = draft.total
  order.updatedAt = nowIso()
}

function matchedItem(sku: string, quantity: number, unit: 'unit' | 'carton', requestedText: string): OrderDraftItem {
  const product = mockDb.products.find(item => item.sku === sku)!
  const unitPrice = unit === 'carton' ? product.wholesaleCartonPrice : product.wholesaleUnitPrice
  return {
    requestedText,
    productId: product.id,
    sku: product.sku,
    productName: product.name,
    packSize: product.packSize,
    quantity,
    unit,
    unitPrice,
    lineTotal: unitPrice * quantity,
    matchStatus: 'matched',
    note: null,
  }
}

/** Scripted retailer answer to the Tapal size question in the Ayesha conversation. */
function scheduleAyeshaAnswer(conversationId: string) {
  const draft = mockDb.drafts[conversationId]
  if (!draft || draft.status !== 'needs_clarification') return

  later(3000, () => {
    const reply = appendMessage(conversationId, { sender: 'retailer', text: '190 g wale, 5 packet', processingStatus: 'extracting' })

    later(2500, () => {
      updateMessage(reply.id, { processingStatus: 'completed' })
      const items = [draft.items[0]!, matchedItem('TAP-TEA-190G', 5, 'unit', '5 packet Tapal chai (190 g)')]
      const total = items.reduce((sum, item) => sum + (item.lineTotal ?? 0), 0)
      applyDraft(conversationId, {
        ...draft,
        status: 'ready',
        items,
        total,
        clarificationQuestions: [],
        updatedAt: nowIso(),
      })
      appendMessage(conversationId, {
        sender: 'assistant',
        text: `Shukriya! Order summary ${draft.orderNumber}: Olpers Milk 1 L x 10 cartons, Tapal Danedar 190 g x 5. Total PKR ${pkrFormatter.format(total)}. Confirm karein?`,
      })
    })
  })
}

export function postStaffReply(conversationId: string, text: string): Message {
  findConversation(conversationId)
  const trimmedText = text.trim()
  if (!trimmedText) throw new ApiError('Reply text is required.', 422, 'validation_error')

  const message = appendMessage(conversationId, { sender: 'staff', text: trimmedText })
  if (conversationId === 'cnv_001') scheduleAyeshaAnswer(conversationId)
  return message
}

export function markConversationRead(conversationId: string) {
  findConversation(conversationId).unreadCount = 0
}

const SIMULATION_CUSTOMER_IDS = ['cus_005', 'cus_006', 'cus_007', 'cus_008']

function createPendingOrder(customerId: string, customerName: string, conversationId: string): Order {
  const timestamp = nowIso()
  const lastNumber = Math.max(...mockDb.orders.map(order => Number(order.orderNumber.replace('OS-', ''))))
  const order: Order = {
    id: `ord_sim_${conversationId}`,
    orderNumber: `OS-${lastNumber + 1}`,
    customerId,
    customerName,
    status: 'draft',
    items: [],
    subtotal: null,
    total: null,
    conversationId,
    hasInvoice: false,
    createdAt: timestamp,
    confirmedAt: null,
    updatedAt: timestamp,
  }
  mockDb.orders.push(order)
  return order
}

/** Simulates a new retailer voice note moving through transcription and extraction. */
export function simulateIncomingVoiceNote(): Conversation {
  const customer = mockDb.customers.find(item =>
    SIMULATION_CUSTOMER_IDS.includes(item.id)
    && !mockDb.conversations.some(conversation => conversation.customerId === item.id),
  )
  if (!customer) throw new ApiError('All demo retailers have already sent a message. Reload to reset.', 409, 'demo_exhausted')

  const conversationId = `cnv_sim_${customer.id}`
  const order = createPendingOrder(customer.id, customer.shopName, conversationId)
  const conversation: Conversation = {
    id: conversationId,
    customerId: customer.id,
    customerName: customer.shopName,
    lastMessagePreview: 'Voice note',
    lastMessageAt: nowIso(),
    unreadCount: 0,
    activeDraftStatus: 'draft',
    activeOrder: { orderId: order.id, orderNumber: order.orderNumber, itemCount: 0, total: null },
    pendingQuestion: null,
    latestVoiceNote: null,
  }
  mockDb.conversations.push(conversation)
  mockDb.drafts[conversationId] = null

  const voiceNote = appendMessage(conversationId, {
    sender: 'retailer',
    type: 'voice',
    audioUrl: MOCK_VOICE_NOTE_URL,
    audioDurationSeconds: 9,
    processingStatus: 'transcribing',
  })
  conversation.latestVoiceNote = { messageId: voiceNote.id, audioUrl: voiceNote.audioUrl, durationSeconds: 9 }

  later(3500, () => {
    updateMessage(voiceNote.id, {
      processingStatus: 'extracting',
      transcript: 'Assalam o alaikum bhai, 3 carton Dalda oil aur 2 carton Surf Excel bhej dein.',
    })
  })

  later(6500, () => {
    updateMessage(voiceNote.id, { processingStatus: 'completed' })
    const surfExcel = mockDb.products.find(product => product.sku === 'SRF-EXL-1KG')!
    applyDraft(conversationId, {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: 'needs_clarification',
      items: [
        {
          requestedText: '3 carton Dalda oil',
          productId: null,
          sku: null,
          productName: 'Dalda Cooking Oil',
          packSize: null,
          quantity: 3,
          unit: 'carton',
          unitPrice: null,
          lineTotal: null,
          matchStatus: 'ambiguous',
          note: 'Available in 1 L and 5 L',
        },
        {
          ...matchedItem('SRF-EXL-1KG', 2, 'carton', '2 carton Surf Excel'),
          lineTotal: null,
          matchStatus: 'insufficient_stock',
          note: `Only ${surfExcel.stockUnits} units in stock (2 cartons = ${surfExcel.unitsPerCarton * 2})`,
        },
      ],
      total: null,
      clarificationQuestions: [
        'Dalda oil ka kaunsa size chahiye: 1 L ya 5 L?',
        `Surf Excel 1 kg ke sirf ${surfExcel.stockUnits} packet stock mein hain. Kya ${surfExcel.stockUnits} packet bhej dein?`,
      ],
      updatedAt: nowIso(),
    })
    appendMessage(conversationId, {
      sender: 'assistant',
      text: `Dalda oil ka kaunsa size chahiye: 1 L ya 5 L? Surf Excel 1 kg ke sirf ${surfExcel.stockUnits} packet stock mein hain.`,
    })
  })

  return conversation
}
