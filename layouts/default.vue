<script setup lang="ts">
import { useSessionStore } from '~/stores/session'

/** Current shell: petrol top navigation bar. */
const sessionStore = useSessionStore()
</script>

<template>
  <div class="flex h-dvh flex-col overflow-hidden bg-muted">
    <!-- Navigation loads live counts, so it only mounts with a session. The page slot stays
         mounted so NuxtPage can finish route changes (e.g. the redirect to /login). -->
    <AppTopNav v-if="sessionStore.isAuthenticated" />
    <slot />
    <MobileTabBar v-if="sessionStore.isAuthenticated" />
  </div>
</template>
