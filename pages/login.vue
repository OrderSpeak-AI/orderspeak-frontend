<script setup lang="ts">
import { ROLE_LABELS } from '~/constants/roles'
import { MOCK_USERS } from '~/mocks/fixtures/users'
import { useSessionStore } from '~/stores/session'
import type { SessionUser } from '~/types/user'

definePageMeta({ layout: 'auth', isPublic: true })
useHead({ title: 'Sign in · OrderSpeak AI' })

const route = useRoute()
const { $auth } = useNuxtApp()
const { isMockMode } = useApi()
const sessionStore = useSessionStore()

const email = ref('')
const password = ref('')
const isPasswordVisible = ref(false)
const isSubmitting = ref(false)
const errorMessage = ref<string | null>(null)

// Notices from the auth layer (expired session, no access) show until the next attempt.
const notice = computed(() => errorMessage.value ?? sessionStore.authNotice)

const canSubmit = computed(() =>
  !isSubmitting.value && email.value.trim().length > 0 && (isMockMode || password.value.length > 0),
)

async function completeSignIn(action: () => Promise<void>) {
  isSubmitting.value = true
  errorMessage.value = null
  sessionStore.setAuthNotice(null)
  try {
    await action()
    await navigateTo(getSafeRedirect(route.query.redirect), { replace: true })
  }
  catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Sign-in failed. Please try again.'
  }
  finally {
    isSubmitting.value = false
  }
}

function submit() {
  if (!canSubmit.value) return
  void completeSignIn(() => $auth.signIn(email.value, password.value))
}

function continueAsDemoUser(user: SessionUser) {
  void completeSignIn(() => $auth.signIn(user.email, ''))
}

function togglePasswordVisibility() {
  isPasswordVisible.value = !isPasswordVisible.value
}
</script>

<template>
  <div class="w-full max-w-sm">
    <div class="rounded-lg border border-default bg-default">
      <div class="border-b border-default px-6 pt-6 pb-5">
        <h1 class="text-lg font-semibold tracking-tight text-highlighted">
          Sign in
        </h1>
        <p class="mt-1 text-sm text-muted">
          Distributor dashboard for order clerks and inventory managers.
        </p>
      </div>

      <form
        class="space-y-4 px-6 py-5"
        novalidate
        @submit.prevent="submit"
      >
        <UAlert
          v-if="notice"
          color="warning"
          variant="subtle"
          icon="i-lucide-circle-alert"
          :description="notice"
          role="alert"
        />

        <UFormField
          label="Email"
          name="email"
        >
          <UInput
            v-model="email"
            type="email"
            autocomplete="username"
            inputmode="email"
            placeholder="you@distributor.pk"
            class="w-full"
            autofocus
          />
        </UFormField>

        <UFormField
          v-if="!isMockMode"
          label="Password"
          name="password"
        >
          <UInput
            v-model="password"
            :type="isPasswordVisible ? 'text' : 'password'"
            autocomplete="current-password"
            class="w-full"
            :ui="{ trailing: 'pe-1' }"
          >
            <template #trailing>
              <UButton
                color="neutral"
                variant="link"
                size="sm"
                :icon="isPasswordVisible ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                :aria-label="isPasswordVisible ? 'Hide password' : 'Show password'"
                :aria-pressed="isPasswordVisible"
                @click="togglePasswordVisibility"
              />
            </template>
          </UInput>
        </UFormField>

        <UButton
          type="submit"
          block
          label="Sign in"
          :loading="isSubmitting"
          :disabled="!canSubmit"
        />

        <p
          v-if="!isMockMode"
          class="text-xs text-muted"
        >
          Forgot your password? Ask your administrator to reset it.
        </p>
      </form>

      <div
        v-if="isMockMode"
        class="rounded-b-lg border-t border-default bg-[#fafaf7] px-6 py-4"
      >
        <p class="eyebrow">
          Demo accounts
        </p>
        <p class="mt-1 text-xs text-muted">
          Demo data mode: no password needed. Supabase sign-in is used when the backend is connected.
        </p>
        <ul class="mt-3 space-y-2">
          <li
            v-for="user in MOCK_USERS"
            :key="user.id"
          >
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-md border border-default bg-default px-3 py-2 text-left transition-colors hover:border-petrol-200 hover:bg-petrol-50 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
              :disabled="isSubmitting"
              @click="continueAsDemoUser(user)"
            >
              <span
                class="flex size-8 shrink-0 items-center justify-center rounded-md bg-ink-100 text-xs font-semibold text-ink-700"
                aria-hidden="true"
              >{{ getInitials(user.fullName) }}</span>
              <span class="min-w-0 flex-1">
                <span class="block text-sm font-medium text-highlighted">{{ ROLE_LABELS[user.role] }}</span>
                <span class="block truncate text-xs text-muted">{{ user.fullName }} · {{ user.email }}</span>
              </span>
              <UIcon
                name="i-lucide-arrow-right"
                class="size-4 text-muted"
              />
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
