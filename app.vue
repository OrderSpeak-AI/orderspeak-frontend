<script setup lang="ts">
import { APP_LAYOUT } from '~/constants/navigation'

const route = useRoute()
// Pages may opt into another layout (e.g. the login page); everything else uses the app shell.
const layoutName = computed(() => (typeof route.meta.layout === 'string' ? route.meta.layout : APP_LAYOUT))
</script>

<template>
  <UApp :toaster="{ position: 'top-right' }">
    <NuxtLayout :name="layoutName">
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
