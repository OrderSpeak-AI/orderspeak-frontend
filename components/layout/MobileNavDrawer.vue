<script setup lang="ts">
const { isMobileNavOpen } = useMobileNav()
const route = useRoute()

// Close the drawer after navigating.
watch(() => route.fullPath, () => {
  isMobileNavOpen.value = false
})
</script>

<template>
  <USlideover
    v-model:open="isMobileNavOpen"
    side="left"
    title="Navigation"
    :ui="{ content: 'max-w-sidebar bg-petrol-500 ring-0' }"
  >
    <template #content>
      <AppSidebar />
    </template>
  </USlideover>
</template>
