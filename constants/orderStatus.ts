export const ORDER_STATUSES = {
  Draft: 'draft',
  NeedsClarification: 'needs_clarification',
  Ready: 'ready',
  Confirmed: 'confirmed',
  Fulfilled: 'fulfilled',
  Cancelled: 'cancelled',
} as const

export type OrderStatus = typeof ORDER_STATUSES[keyof typeof ORDER_STATUSES]

/** Visual tone tokens shared by every status indicator. */
export type StatusTone = 'neutral' | 'attention' | 'info' | 'primary' | 'success' | 'danger'

interface OrderStatusMeta {
  readonly label: string
  readonly description: string
  readonly tone: StatusTone
}

/** Labels are read through translate() at access time, so they follow the app language. */
function defineStatusMeta(status: OrderStatus, tone: StatusTone): OrderStatusMeta {
  return {
    get label() { return translate(`orderStatus.${status}.label`) },
    get description() { return translate(`orderStatus.${status}.description`) },
    tone,
  }
}

export const ORDER_STATUS_META: Record<OrderStatus, OrderStatusMeta> = {
  draft: defineStatusMeta('draft', 'neutral'),
  needs_clarification: defineStatusMeta('needs_clarification', 'attention'),
  ready: defineStatusMeta('ready', 'info'),
  confirmed: defineStatusMeta('confirmed', 'primary'),
  fulfilled: defineStatusMeta('fulfilled', 'success'),
  cancelled: defineStatusMeta('cancelled', 'danger'),
}

interface StatusToneClasses {
  /** Tinted chip background + readable text */
  chip: string
  /** Solid marker colour (dots, stripes) */
  marker: string
}

/** Text shades are chosen for >= 4.5:1 contrast on their tint. */
export const STATUS_TONE_CLASSES: Record<StatusTone, StatusToneClasses> = {
  neutral: { chip: 'bg-ink-100 text-ink-700', marker: 'bg-ink-400' },
  attention: { chip: 'bg-ochre-50 text-ochre-800', marker: 'bg-ochre-500' },
  info: { chip: 'bg-steel-50 text-steel-700', marker: 'bg-steel-500' },
  primary: { chip: 'bg-petrol-50 text-petrol-600', marker: 'bg-petrol-500' },
  success: { chip: 'bg-leaf-50 text-leaf-700', marker: 'bg-leaf-500' },
  danger: { chip: 'bg-brick-50 text-brick-700', marker: 'bg-brick-500' },
}

export const ORDER_STATUS_OPTIONS = Object.values(ORDER_STATUSES).map(status => ({
  get label() { return ORDER_STATUS_META[status].label },
  value: status,
}))

/**
 * PROVISIONAL action eligibility, used only to show or hide buttons.
 * FastAPI makes the real decision and answers 409 when an action is no longer allowed.
 */
export const FULFILLABLE_STATUSES: readonly OrderStatus[] = [ORDER_STATUSES.Confirmed]
export const CANCELLABLE_STATUSES: readonly OrderStatus[] = [
  ORDER_STATUSES.Draft,
  ORDER_STATUSES.NeedsClarification,
  ORDER_STATUSES.Ready,
  ORDER_STATUSES.Confirmed,
]
/** Statuses where the order still waits on the retailer; staff can clarify but never confirm. */
export const AWAITING_RETAILER_STATUSES: readonly OrderStatus[] = [
  ORDER_STATUSES.Draft,
  ORDER_STATUSES.NeedsClarification,
  ORDER_STATUSES.Ready,
]
