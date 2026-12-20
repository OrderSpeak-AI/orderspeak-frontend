<script setup lang="ts">
const { isMobileNavOpen } = useMobileNav()
const route = useRoute()
const { localeProperties } = useI18n()
// The drawer opens from the reading start: left in English, right in Urdu.
const drawerSide = computed(() => (localeProperties.value.dir === 'rtl' ? 'right' : 'left'))

// Close the drawer after navigating.
watch(() => route.fullPath, () => {
  isMobileNavOpen.value = false
})
</script>

<template>
  <USlideover
    v-model:open="isMobileNavOpen"
    :side="drawerSide"
    :title="$t('nav.drawer')"
    :ui="{ content: 'max-w-sidebar bg-petrol-500 ring-0' }"
  >
    <template #content>
      <AppSidebar />
    </template>
  </USlideover>
</template>
