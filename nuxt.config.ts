// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({

  modules: ['@nuxt/ui', '@nuxt/eslint', '@pinia/nuxt'],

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
    ],
  },

})
