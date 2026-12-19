import type { Conversation, Message, OrderDraft, OrderDraftItem } from '~/types/inbox'
import type { Order } from '~/types/order'

type MessageSeed = Omit<Message, 'id' | 'conversationId' | 'audioUrl' | 'audioDurationSeconds' | 'transcript' | 'processingStatus' | 'type' | 'updatedAt'>
  & Partial<Pick<Message, 'type' | 'audioDurationSeconds' | 'transcript'>>

interface ConversationSeed {
  id: string
  customerId: string
  customerName: string
  unreadCount: number
  /** Order whose current status is shown as the conversation's draft status */
  activeOrderId: string | null
  pendingQuestion: string | null
  messages: (orderNumberOf: (orderId: string) => string) => MessageSeed[]
}

const CONVERSATION_SEEDS: ConversationSeed[] = [
  {
    id: 'cnv_001',
    customerId: 'cus_001',
    customerName: 'Ayesha General Store',
    unreadCount: 1,
    activeOrderId: 'ord_ayesha_milk_tea',
    pendingQuestion: 'Tapal Danedar: 190 g or 475 g?',
    messages: () => [
      { sender: 'retailer', type: 'voice', text: null, audioDurationSeconds: 9, transcript: 'Bhai, 10 cartons Olpers milk aur 5 packet Tapal chai bhej dena.', createdAt: '2026-12-19T08:55:00.000Z' },
      { sender: 'assistant', text: 'Olpers 1 L ke 10 cartons available hain. Tapal Danedar ka kaunsa size chahiye: 190 g ya 475 g?', createdAt: '2026-12-19T08:56:30.000Z' },
    ],
  },
  {
    id: 'cnv_004',
    customerId: 'cus_004',
    customerName: 'Madina Kiryana',
    unreadCount: 0,
    activeOrderId: 'ord_madina_noodles',
    pendingQuestion: null,
    messages: orderNumberOf => [
      { sender: 'retailer', text: '1 carton Knorr noodles aur 6 Sufi oil 1 litre', createdAt: '2026-12-19T06:10:00.000Z' },
      { sender: 'assistant', text: `Order summary ${orderNumberOf('ord_madina_noodles')}: Knorr Noodles Chicken 1 carton, Sufi Cooking Oil 1 L x 6. Total PKR 9,414. Confirm karein?`, createdAt: '2026-12-19T06:11:00.000Z' },
    ],
  },
  {
    id: 'cnv_002',
    customerId: 'cus_002',
    customerName: 'Hassan Mart',
    unreadCount: 0,
    activeOrderId: null,
    pendingQuestion: null,
    messages: orderNumberOf => [
      { sender: 'retailer', text: 'Ek carton Shan biryani masala aur 24 National namak', createdAt: '2026-12-18T08:40:00.000Z' },
      { sender: 'assistant', text: `Order ${orderNumberOf('ord_hassan_spices')} confirmed. Invoice ready.`, createdAt: '2026-12-18T08:42:00.000Z' },
    ],
  },
  {
    id: 'cnv_003',
    customerId: 'cus_003',
    customerName: 'Al-Noor Grocery',
    unreadCount: 0,
    activeOrderId: null,
    pendingQuestion: null,
    messages: orderNumberOf => [
      { sender: 'staff', text: `Order ${orderNumberOf('ord_noor_tea')} is fulfilled.`, createdAt: '2026-12-17T16:00:00.000Z' },
    ],
  },
]

/** Placeholder recording served from /public; real notes come from Supabase Storage. */
export const MOCK_VOICE_NOTE_URL = '/mock-audio/sample-voice-note.wav'

function toMessage(conversationId: string, seed: MessageSeed, index: number): Message {
  const type = seed.type ?? 'text'
  return {
    id: `${conversationId}_msg_${index + 1}`,
    conversationId,
    sender: seed.sender,
    type,
    text: seed.text,
    audioUrl: type === 'voice' ? MOCK_VOICE_NOTE_URL : null,
    audioDurationSeconds: seed.audioDurationSeconds ?? null,
    transcript: seed.transcript ?? null,
    processingStatus: 'completed',
    createdAt: seed.createdAt,
    updatedAt: seed.createdAt,
  }
}

function getPreview(message: Message): string {
  if (message.text) return message.text
  if (message.transcript) return message.transcript
  return 'Voice note'
}

function toActiveOrder(order: Order | undefined): Conversation['activeOrder'] {
  if (!order) return null
  return { orderId: order.id, orderNumber: order.orderNumber, itemCount: order.items.length, total: order.total }
}

function toLatestVoiceNote(conversationMessages: Message[]): Conversation['latestVoiceNote'] {
  const voiceNote = conversationMessages.filter(message => message.sender === 'retailer' && message.type === 'voice').at(-1)
  if (!voiceNote) return null
  return { messageId: voiceNote.id, audioUrl: voiceNote.audioUrl, durationSeconds: voiceNote.audioDurationSeconds }
}

function toDraftItem(item: Order['items'][number], requestedText: string): OrderDraftItem {
  return {
    requestedText,
    productId: item.productId,
    sku: item.sku,
    productName: item.productName,
    packSize: item.packSize,
    quantity: item.quantity,
    unit: item.unit,
    unitPrice: item.unitPrice,
    lineTotal: item.lineTotal,
    matchStatus: 'matched',
    note: null,
  }
}

/** Order drafts keyed by conversation id; null where the conversation has no active draft. */
export function createDraftFixtures(orders: Order[]): Record<string, OrderDraft | null> {
  const orderById = new Map(orders.map(order => [order.id, order]))
  const ayeshaOrder = orderById.get('ord_ayesha_milk_tea')!
  const madinaOrder = orderById.get('ord_madina_noodles')!
  const olpersItem = ayeshaOrder.items.find(item => item.sku === 'OLP-MLK-1L')!

  return {
    cnv_001: {
      orderId: ayeshaOrder.id,
      orderNumber: ayeshaOrder.orderNumber,
      status: ayeshaOrder.status,
      items: [
        toDraftItem(olpersItem, '10 cartons Olpers milk'),
        {
          requestedText: '5 packet Tapal chai',
          productId: null,
          sku: null,
          productName: 'Tapal Danedar',
          packSize: null,
          quantity: 5,
          unit: 'unit',
          unitPrice: null,
          lineTotal: null,
          matchStatus: 'ambiguous',
          note: 'Available in 190 g and 475 g',
        },
      ],
      total: null,
      clarificationQuestions: ['Tapal Danedar ka kaunsa size chahiye: 190 g ya 475 g?'],
      updatedAt: '2026-12-19T08:56:30.000Z',
    },
    cnv_004: {
      orderId: madinaOrder.id,
      orderNumber: madinaOrder.orderNumber,
      status: madinaOrder.status,
      items: [
        toDraftItem(madinaOrder.items[0]!, '1 carton Knorr noodles'),
        toDraftItem(madinaOrder.items[1]!, '6 Sufi oil 1 litre'),
      ],
      total: madinaOrder.total,
      clarificationQuestions: [],
      updatedAt: '2026-12-19T06:11:00.000Z',
    },
    cnv_002: null,
    cnv_003: null,
  }
}

export function createInboxFixtures(orders: Order[]): { conversations: Conversation[], messages: Message[] } {
  const orderById = new Map(orders.map(order => [order.id, order]))
  const orderNumberOf = (orderId: string) => orderById.get(orderId)?.orderNumber ?? 'order'

  const messages = CONVERSATION_SEEDS.flatMap(seed =>
    seed.messages(orderNumberOf).map((messageSeed, index) => toMessage(seed.id, messageSeed, index)),
  )

  const conversations = CONVERSATION_SEEDS.map((seed) => {
    const conversationMessages = messages.filter(message => message.conversationId === seed.id)
    const lastMessage = conversationMessages.at(-1)!
    const activeOrder = seed.activeOrderId ? orderById.get(seed.activeOrderId) : undefined
    return {
      id: seed.id,
      customerId: seed.customerId,
      customerName: seed.customerName,
      lastMessagePreview: getPreview(lastMessage),
      lastMessageAt: lastMessage.createdAt,
      unreadCount: seed.unreadCount,
      activeDraftStatus: activeOrder?.status ?? null,
      activeOrder: toActiveOrder(activeOrder),
      pendingQuestion: seed.pendingQuestion,
      latestVoiceNote: toLatestVoiceNote(conversationMessages),
    }
  })

  return { conversations, messages }
}
