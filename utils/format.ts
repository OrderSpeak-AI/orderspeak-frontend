/** Intl locale per app language. Urdu keeps 0–9 digits (latn) to match invoices, SKUs and order numbers. */
const INTL_LOCALES: Record<string, string> = {
  en: 'en-PK',
  ur: 'ur-PK-u-nu-latn',
}

function createFormatters(intlLocale: string) {
  return {
    currency: new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: 'PKR',
      currencyDisplay: 'code',
      maximumFractionDigits: 0,
    }),
    number: new Intl.NumberFormat(intlLocale),
    dateTime: new Intl.DateTimeFormat(intlLocale, { dateStyle: 'medium', timeStyle: 'short' }),
    time: new Intl.DateTimeFormat(intlLocale, { hour: 'numeric', minute: '2-digit' }),
    longDay: new Intl.DateTimeFormat(intlLocale, { weekday: 'long', day: 'numeric', month: 'short' }),
    weekday: new Intl.DateTimeFormat(intlLocale, { weekday: 'short', timeZone: 'UTC' }),
    dayMonth: new Intl.DateTimeFormat(intlLocale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }),
  }
}

let formatters = createFormatters(INTL_LOCALES.en!)

/**
 * Bumped on every language switch. Reading it inside the helpers makes templates and
 * computeds that format values re-render when the language changes.
 */
const formatLocaleVersion = ref(0)

/** Called by plugins/00.i18n-bridge.ts whenever the app language changes. */
export function setFormatLocale(appLocale: string) {
  formatters = createFormatters(INTL_LOCALES[appLocale] ?? INTL_LOCALES.en!)
  formatLocaleVersion.value += 1
}

function getFormatters() {
  void formatLocaleVersion.value
  return formatters
}

/** Formats a backend-provided PKR amount. Display only, never used for calculation. */
export function formatCurrency(amount: number): string {
  return getFormatters().currency.format(amount)
}

export function formatNumber(value: number): string {
  return getFormatters().number.format(value)
}

export function formatDateTime(isoDate: string): string {
  return getFormatters().dateTime.format(new Date(isoDate))
}

/** Time of day for message timestamps, e.g. "1:55 pm". */
export function formatTime(isoDate: string): string {
  return getFormatters().time.format(new Date(isoDate))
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
  if (dayKey === toLocalDayKey(now)) return translate('time.today')
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (dayKey === toLocalDayKey(yesterday)) return translate('time.yesterday')
  return getFormatters().longDay.format(new Date(isoDate))
}

/** Formats a calendar day (YYYY-MM-DD) as "Fri". */
export function formatWeekday(calendarDate: string): string {
  return getFormatters().weekday.format(new Date(`${calendarDate}T00:00:00.000Z`))
}

/** Formats a calendar day (YYYY-MM-DD) as "Fri, 18 Dec". */
export function formatCalendarDay(calendarDate: string): string {
  return getFormatters().dayMonth.format(new Date(`${calendarDate}T00:00:00.000Z`))
}

const SHORT_UNITS: Array<[string, number]> = [
  ['time.daysAgo', 86_400],
  ['time.hoursAgo', 3_600],
  ['time.minutesAgo', 60],
]

/** Compact relative time for dense lists: "5m ago", "19h ago", "3d ago". */
export function formatShortRelativeTime(isoDate: string, now: Date = new Date()): string {
  void formatLocaleVersion.value
  const elapsedSeconds = Math.max(0, Math.round((now.getTime() - new Date(isoDate).getTime()) / 1000))
  for (const [key, secondsInUnit] of SHORT_UNITS) {
    if (elapsedSeconds >= secondsInUnit) return translate(key, { n: Math.floor(elapsedSeconds / secondsInUnit) })
  }
  return translate('time.justNow')
}

/** Formats seconds as m:ss for audio durations. */
export function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function getInitials(name: string): string {
  // Initials only make sense for Latin names; Urdu-script names show their first letter.
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0]?.toUpperCase() ?? '')
    .join('')
}
