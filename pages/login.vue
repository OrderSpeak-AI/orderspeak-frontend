<script setup lang="ts">
import { ROLE_LABELS } from '~/constants/roles'
import { MOCK_USERS } from '~/mocks/fixtures/users'
import { useSessionStore } from '~/stores/session'
import type { SessionUser } from '~/types/user'

definePageMeta({ layout: 'auth', isPublic: true })
const { t } = useI18n()
useHead({ title: () => t('auth.pageTitle') })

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

function getMissingFieldMessage(): string | null {
  if (email.value.trim().length === 0) return t('auth.enterEmail')
  if (!isMockMode && password.value.length === 0) return t('auth.enterPassword')
  return null
}

async function completeSignIn(action: () => Promise<void>) {
  isSubmitting.value = true
  errorMessage.value = null
  sessionStore.setAuthNotice(null)
  try {
    await action()
    await navigateTo(getSafeRedirect(route.query.redirect), { replace: true })
  }
  catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t('auth.signInFailed')
  }
  finally {
    isSubmitting.value = false
  }
}

function submit() {
  if (isSubmitting.value) return
  const missingFieldMessage = getMissingFieldMessage()
  if (missingFieldMessage) {
    errorMessage.value = missingFieldMessage
    return
  }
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
  <div class="grid min-h-dvh bg-[#fafbf8] lg:grid-cols-[minmax(0,52fr)_minmax(0,48fr)]">
    <AuthBrandPanel class="px-6 pt-6 pb-7 sm:px-10 sm:pt-9 lg:px-14 lg:pt-12 xl:px-20 lg:short:pt-8" />

    <main class="flex items-start justify-center px-5 py-8 sm:py-12 lg:items-center lg:px-12">
      <div class="w-full max-w-md">
        <div class="mb-6 flex justify-end">
          <LocaleSwitch />
        </div>
        <p class="flex items-center gap-3 text-sm font-semibold tracking-[0.18em] text-petrol-500 uppercase rtl:text-base rtl:tracking-normal">
          <UIcon
            name="i-lucide-warehouse"
            class="size-7"
            aria-hidden="true"
          />
          {{ $t('auth.portal') }}
        </p>
        <h1 class="mt-5 text-3xl font-bold tracking-tight text-highlighted sm:text-4xl">
          {{ $t('auth.welcome') }}
        </h1>
        <p class="mt-2 text-muted">
          {{ $t('auth.intro') }}
        </p>

        <form
          class="mt-7 space-y-5"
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
            :label="$t('auth.email')"
            name="email"
            :ui="{ label: 'font-semibold text-highlighted' }"
          >
            <UInput
              v-model="email"
              type="email"
              size="xl"
              icon="i-lucide-mail"
              autocomplete="username"
              inputmode="email"
              placeholder="you@distributor.pk"
              dir="ltr"
              class="w-full"
              autofocus
            />
          </UFormField>

          <UFormField
            v-if="!isMockMode"
            :label="$t('auth.password')"
            name="password"
            :ui="{ label: 'font-semibold text-highlighted' }"
          >
            <UInput
              v-model="password"
              :type="isPasswordVisible ? 'text' : 'password'"
              size="xl"
              icon="i-lucide-lock"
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
                  :aria-label="isPasswordVisible ? $t('auth.hidePassword') : $t('auth.showPassword')"
                  :aria-pressed="isPasswordVisible"
                  @click="togglePasswordVisibility"
                />
              </template>
            </UInput>
          </UFormField>

          <UButton
            type="submit"
            block
            size="xl"
            :label="$t('auth.signIn')"
            trailing-icon="i-lucide-arrow-right"
            class="bg-brand-night font-semibold hover:bg-petrol-700"
            :loading="isSubmitting"
          />

          <p
            v-if="!isMockMode"
            class="text-sm text-muted"
          >
            {{ $t('auth.forgot') }}
          </p>
        </form>

        <template v-if="isMockMode">
          <div
            class="my-7 flex items-center gap-4 text-sm text-muted"
            role="separator"
          >
            <span class="h-px flex-1 bg-ink-200" />
            {{ $t('auth.orDemo') }}
            <span class="h-px flex-1 bg-ink-200" />
          </div>

          <ul class="space-y-3">
            <li
              v-for="(user, index) in MOCK_USERS"
              :key="user.id"
            >
              <button
                type="button"
                class="flex w-full items-center gap-4 rounded-lg border border-default bg-default px-4 py-3 text-start transition-colors hover:border-petrol-300 hover:bg-petrol-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
                :disabled="isSubmitting"
                :aria-label="$t('auth.continueAs', { role: ROLE_LABELS[user.role], name: user.fullName })"
                @click="continueAsDemoUser(user)"
              >
                <span
                  class="flex size-11 shrink-0 items-center justify-center rounded-md text-base font-bold"
                  :class="index % 2 === 0 ? 'bg-mint-200 text-petrol-600' : 'bg-ochre-100 text-ochre-800'"
                  aria-hidden="true"
                >{{ getInitials(user.fullName) }}</span>
                <span class="min-w-0 flex-1">
                  <span class="block font-semibold text-highlighted">{{ ROLE_LABELS[user.role] }}</span>
                  <span class="block truncate text-sm text-muted">{{ user.fullName }}</span>
                </span>
                <UIcon
                  name="i-lucide-chevron-right"
                  class="size-5 text-muted"
                  aria-hidden="true"
                />
              </button>
            </li>
          </ul>

          <p class="mt-6 text-center text-sm text-muted">
            {{ $t('auth.demoNoPassword') }}
          </p>
        </template>
      </div>
    </main>
  </div>
</template>
