// Messages live in i18n/locales/*.json; this only sets runtime behaviour.
export default defineI18nConfig(() => ({
  legacy: false,
  fallbackLocale: 'en',
  // Urdu strings are complete; a missing key falls back to English silently in production.
  missingWarn: import.meta.dev,
  fallbackWarn: import.meta.dev,
}))
