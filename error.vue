<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const isNotFound = computed(() => props.error.statusCode === 404)
const title = computed(() => (isNotFound.value ? 'Page not found' : 'Something went wrong'))
const description = computed(() => (isNotFound.value
  ? 'The page you are looking for does not exist.'
  : props.error.message))

function goHome() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <UApp>
    <main class="flex min-h-screen items-center justify-center bg-muted p-6">
      <UCard class="w-full max-w-md text-center">
        <p class="text-sm font-semibold text-primary">
          {{ error.statusCode }}
        </p>
        <h1 class="mt-1 text-xl font-semibold text-highlighted">
          {{ title }}
        </h1>
        <p class="mt-2 text-sm text-muted">
          {{ description }}
        </p>
        <UButton
          class="mt-6"
          label="Back to dashboard"
          icon="i-lucide-arrow-left"
          @click="goHome"
        />
      </UCard>
    </main>
  </UApp>
</template>
