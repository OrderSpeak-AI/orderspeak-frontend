<script setup lang="ts">
import { en as uiEnglish, ur as uiUrdu } from '@nuxt/ui/locale'
import { APP_LAYOUT } from '~/constants/navigation'

const route = useRoute()
// Pages may opt into another layout (e.g. the login page); everything else uses the app shell.
const layoutName = computed(() => (typeof route.meta.layout === 'string' ? route.meta.layout : APP_LAYOUT))

const { locale, localeProperties } = useI18n()
// Nuxt UI's own strings and reading direction follow the app language.
const uiLocale = computed(() => (locale.value === 'ur' ? uiUrdu : uiEnglish))

useHead({
  htmlAttrs: {
    lang: () => localeProperties.value.language ?? 'en-PK',
    dir: () => localeProperties.value.dir ?? 'ltr',
  },
})
</script>

<template>
  <UApp
    :locale="uiLocale"
    :toaster="{ position: locale === 'ur' ? 'top-left' : 'top-right' }"
  >
    <NuxtLayout :name="layoutName">
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
