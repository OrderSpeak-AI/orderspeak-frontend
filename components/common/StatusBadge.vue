<script setup lang="ts">
import { ORDER_STATUS_META } from '~/constants/orderStatus'
import type { OrderStatus } from '~/types/order'

const props = defineProps<{
  status: OrderStatus
}>()

const statusMeta = computed(() => ORDER_STATUS_META[props.status])
</script>

<template>
  <ToneChip
    :label="statusMeta.label"
    :tone="statusMeta.tone"
  />
</template>
