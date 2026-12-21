<script setup lang="ts">
import { useSessionStore } from '~/stores/session'

/** Current shell: petrol top navigation bar. */
const sessionStore = useSessionStore()
const route = useRoute()
const tour = useProductTour()

// First visit to the dashboard for each user: start the tour once. Replay is in the account menu.
watch(
  () => [sessionStore.user?.id, route.path] as const,
  ([userId, path]) => {
    if (userId && path === '/' && !tour.isRunning.value && !tour.hasSeenTour()) void tour.start()
  },
  { immediate: true },
)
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
