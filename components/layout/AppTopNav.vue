<script setup lang="ts">
const { items, isActive, getCount } = useNavigation()
</script>

<template>
  <header class="shrink-0 bg-petrol-500 text-white">
    <div class="mx-auto flex h-header w-full max-w-content items-center gap-6 px-4 lg:px-6">
      <NuxtLink
        to="/"
        class="flex shrink-0 items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
        :aria-label="$t('nav.homeLink')"
      >
        <AppLogo class="size-6 text-white" />
        <span class="text-[15px] font-semibold tracking-tight">
          OrderSpeak <span class="font-medium text-petrol-200">AI</span>
        </span>
      </NuxtLink>

      <nav
        :aria-label="$t('nav.main')"
        data-tour="main-nav"
        class="hidden h-full lg:block"
      >
        <ul class="flex h-full items-stretch">
          <li
            v-for="item in items"
            :key="item.to"
          >
            <NuxtLink
              :to="item.to"
              :aria-current="isActive(item) ? 'page' : undefined"
              class="group relative flex h-full items-center gap-2 px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white/70"
              :class="isActive(item) ? 'font-medium text-white' : 'text-petrol-100/85 hover:bg-white/5 hover:text-white'"
            >
              <UIcon
                :name="item.icon"
                class="size-[18px] shrink-0"
                :class="isActive(item) ? 'text-white' : 'text-petrol-200 group-hover:text-white'"
              />
              <span class="whitespace-nowrap">{{ item.label }}</span>
              <NavCount :count="getCount(item)" />
              <span
                v-if="isActive(item)"
                class="absolute inset-x-3 bottom-0 h-0.5 rounded-t-full bg-white"
                aria-hidden="true"
              />
            </NuxtLink>
          </li>
        </ul>
      </nav>

      <div class="ms-auto flex items-center gap-2">
        <LocaleSwitch
          tone="onDark"
          data-tour="locale-switch"
        />
        <div data-tour="account-menu">
          <AppUserMenu placement="topbar" />
        </div>
      </div>
    </div>
  </header>
</template>
