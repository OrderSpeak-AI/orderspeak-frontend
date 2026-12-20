/**
 * Bridge so non-component code (label constants, formatters, API errors) can translate.
 * Set once by plugins/i18n-bridge.ts. Reads the active locale reactively, so labels
 * read inside templates or computeds update when the language changes.
 */
type Translator = (key: string, named?: Record<string, unknown>, plural?: number) => string

let translator: Translator | null = null

export function setTranslator(next: Translator) {
  translator = next
}

export function translate(key: string, named?: Record<string, unknown>): string {
  return translator ? translator(key, named) : key
}

/** Pipe-separated plural messages, e.g. "{n} item | {n} items". */
export function translatePlural(key: string, count: number, named?: Record<string, unknown>): string {
  return translator ? translator(key, { n: formatNumber(count), ...named }, count) : key
}

/**
 * Wraps text of unknown direction (retailer names, English questions) in
 * Unicode isolates so it reads correctly inside a sentence of the other script.
 */
export function isolate(text: string): string {
  return `\u2068${text}\u2069`
}
