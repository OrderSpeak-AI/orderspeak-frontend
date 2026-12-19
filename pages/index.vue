<script setup lang="ts">
import { ROLES } from '~/constants/roles'
import { useSessionStore } from '~/stores/session'

/**
 * Home dashboard, tailored to the signed-in role (PRD: the order clerk reviews orders and
 * handles exceptions; the inventory manager manages products, prices, stock and orders).
 * This only changes what is shown first; FastAPI still enforces what each role may do.
 */
const sessionStore = useSessionStore()
const isInventoryManager = computed(() => sessionStore.user?.role === ROLES.InventoryManager)
</script>

<template>
  <ManagerDashboard v-if="isInventoryManager" />
  <ClerkDashboard v-else />
</template>
