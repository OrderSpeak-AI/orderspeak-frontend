<script setup lang="ts">
/** Vertical navigation for the sidebar layout and the mobile drawer. */
const { items, isActive, getCount } = useNavigation()
</script>

<template>
  <nav :aria-label="$t('nav.main')">
    <ul class="space-y-0.5">
      <li
        v-for="item in items"
        :key="item.to"
      >
        <NuxtLink
          :to="item.to"
          :aria-current="isActive(item) ? 'page' : undefined"
          class="group relative flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white/70"
          :class="isActive(item)
            ? 'bg-petrol-600 font-medium text-white'
            : 'text-petrol-100/85 hover:bg-white/6 hover:text-white'"
        >
          <span
            v-if="isActive(item)"
            class="absolute inset-y-2 start-0 w-0.5 rounded-full bg-white/80"
            aria-hidden="true"
          />
          <UIcon
            :name="item.icon"
            class="size-[18px] shrink-0"
            :class="isActive(item) ? 'text-white' : 'text-petrol-200 group-hover:text-white'"
          />
          <span class="truncate">{{ item.label }}</span>
          <NavCount
            :count="getCount(item)"
            class="ms-auto"
          />
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
