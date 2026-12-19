<script setup lang="ts">
import { useSessionStore } from '~/stores/session'

/** Previous shell: fixed petrol sidebar. Enable via APP_LAYOUT in constants/navigation.ts. */
const sessionStore = useSessionStore()
const { isMobileNavOpen } = useMobileNav()

function openMobileNav() {
  isMobileNavOpen.value = true
}
</script>

<template>
  <div class="flex h-dvh overflow-hidden bg-muted">
    <!-- Navigation loads live counts, so it only mounts with a session. -->
    <aside
      v-if="sessionStore.isAuthenticated"
      class="hidden w-sidebar shrink-0 lg:flex"
    >
      <AppSidebar />
    </aside>

    <MobileNavDrawer v-if="sessionStore.isAuthenticated" />

    <div class="flex min-w-0 flex-1 flex-col">
      <div class="flex h-header shrink-0 items-center gap-2 bg-petrol-500 px-4 text-white lg:hidden">
        <button
          type="button"
          class="-ms-1.5 flex size-9 items-center justify-center rounded-md hover:bg-white/6"
          aria-label="Open navigation"
          @click="openMobileNav"
        >
          <UIcon
            name="i-lucide-menu"
            class="size-5"
          />
        </button>
        <AppLogo class="size-6 text-white" />
        <span class="text-[15px] font-semibold">OrderSpeak <span class="font-medium text-petrol-200">AI</span></span>
      </div>
      <slot />
    </div>
  </div>
</template>
