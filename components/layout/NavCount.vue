<script setup lang="ts">
defineProps<{
  count: number
}>()
</script>

<template>
  <span
    v-if="count > 0"
    class="figure inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-white px-1 text-[11px] font-semibold text-petrol-600"
  >
    {{ count }}<span class="sr-only"> unread</span>
  </span>
</template>
