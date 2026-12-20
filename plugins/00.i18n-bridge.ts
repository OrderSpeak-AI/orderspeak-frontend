/** Wires the i18n instance into the plain-TS helpers (translate, formatters). */
export default defineNuxtPlugin({
  name: 'i18n-bridge',
  setup(nuxtApp) {
    const i18n = (nuxtApp as ReturnType<typeof useNuxtApp>).$i18n
    setTranslator((key, named, plural) =>
      plural === undefined ? i18n.t(key, named ?? {}) : i18n.t(key, named ?? {}, plural),
    )
    setFormatLocale(i18n.locale.value)
    watch(i18n.locale, locale => setFormatLocale(locale))
  },
})
