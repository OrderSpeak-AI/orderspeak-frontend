// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({

  modules: ['@nuxt/ui', '@nuxt/eslint', '@pinia/nuxt', '@nuxtjs/i18n'],

  // Dashboard is an authenticated, client-driven app; SSR adds no value here.
  ssr: false,

  // Components are referenced by file name (e.g. <StatusBadge />), not folder-prefixed.
  components: [{ path: '~/components', pathPrefix: false }],
  devtools: { enabled: true },

  app: {
    head: {
      title: 'OrderSpeak AI · Distributor',
      meta: [
        { name: 'description', content: 'OrderSpeak AI distributor dashboard' },
        // viewport-fit=cover exposes safe-area insets for the mobile tab bar.
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#034541' },
      ],
      link: [
        // .ico (32 px) for older browsers; SVG wins where supported.
        { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
    },
  },

  // Nuxt UI v3 is the last major supporting Nuxt 3 (v4 requires Nuxt >= 4.1).

  css: ['~/assets/css/main.css'],

  // Light theme only: the brand palette is designed and contrast-checked for light surfaces.
  ui: {
    colorMode: false,
  },

  runtimeConfig: {
    public: {
      apiMode: 'mock',
      apiBaseUrl: 'http://localhost:8000/api/v1',
      pollIntervalMs: 4000,
      // Public by design: the anon key only works within Supabase row-level security.
      // Never put the service-role key here.
      supabaseUrl: '',
      supabaseAnonKey: '',
    },
  },
  devServer: {
    port: 3010,
  },
  compatibilityDate: '2025-07-15',

  typescript: {
    strict: true,
  },

  eslint: {
    config: {
      stylistic: true,
    },
  },

  fonts: {
    families: [
      { name: 'IBM Plex Sans', provider: 'google', weights: [400, 500, 600] },
      { name: 'IBM Plex Mono', provider: 'google', weights: [400, 500] },
      // Urdu script; Latin text and digits keep using IBM Plex Sans.
      { name: 'Noto Naskh Arabic', provider: 'google', weights: [400, 500, 600, 700] },
    ],
  },

  // English / Urdu. No URL prefixes: the choice is kept in a cookie and applies app-wide.
  i18n: {
    locales: [
      { code: 'en', language: 'en-PK', dir: 'ltr', name: 'English', file: 'en.json' },
      { code: 'ur', language: 'ur-PK', dir: 'rtl', name: 'اردو', file: 'ur.json' },
    ],
    defaultLocale: 'en',
    strategy: 'no_prefix',
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'orderspeak_locale',
      redirectOn: 'root',
      fallbackLocale: 'en',
      alwaysRedirect: false,
    },
    vueI18n: './i18n.config.ts',
  },

})
