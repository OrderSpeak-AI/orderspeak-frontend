const currencyFormatter = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
  currencyDisplay: 'code',
  maximumFractionDigits: 0,
})

const numberFormatter = new Intl.NumberFormat('en-PK')

const dateTimeFormatter = new Intl.DateTimeFormat('en-PK', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const timeFormatter = new Intl.DateTimeFormat('en-PK', { hour: 'numeric', minute: '2-digit' })
const longDayFormatter = new Intl.DateTimeFormat('en-PK', { weekday: 'long', day: 'numeric', month: 'short' })

const weekdayFormatter = new Intl.DateTimeFormat('en-PK', { weekday: 'short', timeZone: 'UTC' })
const dayMonthFormatter = new Intl.DateTimeFormat('en-PK', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })

/** Formats a backend-provided PKR amount. Display only, never used for calculation. */
export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount)
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

export function formatDateTime(isoDate: string): string {
  return dateTimeFormatter.format(new Date(isoDate))
}

/** Time of day for message timestamps, e.g. "1:55 pm". */
export function formatTime(isoDate: string): string {
  return timeFormatter.format(new Date(isoDate))
}

function toLocalDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

/** Local calendar key used to group messages by day. */
export function getDayKey(isoDate: string): string {
  return toLocalDayKey(new Date(isoDate))
}

/** Day separator label: "Today", "Yesterday" or "Friday, 18 Dec". */
export function formatDayLabel(isoDate: string, now: Date = new Date()): string {
  const dayKey = getDayKey(isoDate)
  if (dayKey === toLocalDayKey(now)) return 'Today'
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (dayKey === toLocalDayKey(yesterday)) return 'Yesterday'
  return longDayFormatter.format(new Date(isoDate))
}

/** Formats a calendar day (YYYY-MM-DD) as "Fri". */
export function formatWeekday(calendarDate: string): string {
  return weekdayFormatter.format(new Date(`${calendarDate}T00:00:00.000Z`))
}

/** Formats a calendar day (YYYY-MM-DD) as "Fri, 18 Dec". */
export function formatCalendarDay(calendarDate: string): string {
  return dayMonthFormatter.format(new Date(`${calendarDate}T00:00:00.000Z`))
}

const SHORT_UNITS: Array<[string, number]> = [
  ['d', 86_400],
  ['h', 3_600],
  ['m', 60],
]

/** Compact relative time for dense lists: "5m ago", "19h ago", "3d ago". */
export function formatShortRelativeTime(isoDate: string, now: Date = new Date()): string {
  const elapsedSeconds = Math.max(0, Math.round((now.getTime() - new Date(isoDate).getTime()) / 1000))
  for (const [suffix, secondsInUnit] of SHORT_UNITS) {
    if (elapsedSeconds >= secondsInUnit) return `${Math.floor(elapsedSeconds / secondsInUnit)}${suffix} ago`
  }
  return 'just now'
}

/** Formats seconds as m:ss for audio durations. */
export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0]?.toUpperCase() ?? '')
    .join('')
}
