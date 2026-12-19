<template>
  <div class="flex h-full w-full flex-col bg-petrol-500 text-white">
    <div class="flex h-header shrink-0 items-center px-4">
      <NuxtLink
        to="/"
        class="flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
        aria-label="OrderSpeak AI, dashboard"
      >
        <AppLogo class="size-6 text-white" />
        <span class="text-[15px] font-semibold tracking-tight">
          OrderSpeak <span class="font-medium text-petrol-200">AI</span>
        </span>
      </NuxtLink>
    </div>

    <div class="flex-1 overflow-y-auto px-2 py-2">
      <AppNavigation />
    </div>

    <div class="shrink-0 border-t border-white/10 p-2">
      <AppUserMenu />
    </div>
  </div>
</template>
