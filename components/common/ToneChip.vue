<script setup lang="ts">
import { STATUS_TONE_CLASSES, type StatusTone } from '~/constants/orderStatus'

const props = defineProps<{
  label: string
  tone: StatusTone
}>()

const toneClasses = computed(() => STATUS_TONE_CLASSES[props.tone])
</script>

<template>
  <span
    class="inline-flex h-5 items-center gap-1.5 rounded-sm px-1.5 text-xs font-medium whitespace-nowrap"
    :class="toneClasses.chip"
  >
    <span
      class="size-1.5 shrink-0 rounded-full"
      :class="toneClasses.marker"
      aria-hidden="true"
    />
    {{ label }}
  </span>
</template>
