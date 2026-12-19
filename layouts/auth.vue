<script setup lang="ts">
/** Minimal shell for signed-out pages: no navigation, brand bar only. */
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-muted">
    <header class="bg-petrol-500 text-white">
      <div class="mx-auto flex h-header w-full max-w-content items-center px-4 lg:px-6">
        <span class="flex items-center gap-2">
          <AppLogo class="size-6 text-white" />
          <span class="text-[15px] font-semibold tracking-tight">
            OrderSpeak <span class="font-medium text-petrol-200">AI</span>
          </span>
        </span>
      </div>
    </header>
    <main class="flex flex-1 items-start justify-center px-4 py-10 sm:items-center sm:py-16">
      <slot />
    </main>
  </div>
</template>
