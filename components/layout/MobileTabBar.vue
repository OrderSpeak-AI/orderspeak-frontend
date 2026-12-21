<script setup lang="ts">
/** Bottom navigation below the lg breakpoint, where the top bar has no room for links. */
const { items, isActive, getCount } = useNavigation()
</script>

<template>
  <nav
    :aria-label="$t('nav.main')"
    data-tour="main-nav"
    class="shrink-0 border-t border-default bg-default pb-[env(safe-area-inset-bottom)] lg:hidden"
  >
    <ul class="mx-auto grid h-14 max-w-xl grid-cols-5">
      <li
        v-for="item in items"
        :key="item.to"
      >
        <NuxtLink
          :to="item.to"
          :aria-current="isActive(item) ? 'page' : undefined"
          class="relative flex h-full flex-col items-center justify-center gap-1 text-[11px] leading-none rtl:gap-0 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary"
          :class="isActive(item) ? 'font-semibold text-petrol-600' : 'font-medium text-ink-600 hover:text-highlighted'"
        >
          <span
            v-if="isActive(item)"
            class="absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-primary"
            aria-hidden="true"
          />
          <span class="relative">
            <UIcon
              :name="item.icon"
              class="size-5"
            />
            <span
              v-if="getCount(item) > 0"
              class="figure absolute -top-1.5 start-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white ring-2 ring-white"
              aria-hidden="true"
            >{{ getCount(item) }}</span>
          </span>
          <span class="max-w-full truncate px-0.5 leading-[1.3] rtl:leading-[1.7]">{{ item.shortLabel }}</span>
          <span
            v-if="getCount(item) > 0"
            class="sr-only"
          >{{ $t('nav.unread', { n: getCount(item) }) }}</span>
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
