<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { ROLE_LABELS } from '~/constants/roles'
import { MOCK_USERS } from '~/mocks/fixtures/users'
import { useSessionStore } from '~/stores/session'

const props = withDefaults(defineProps<{
  placement?: 'sidebar' | 'topbar'
}>(), {
  placement: 'sidebar',
})

const isTopbar = computed(() => props.placement === 'topbar')

const sessionStore = useSessionStore()
const { isMockMode } = useApi()
const { $auth } = useNuxtApp()
const { t, locale, setLocale } = useI18n()
const tour = useProductTour()

const roleLabel = computed(() => (sessionStore.user ? ROLE_LABELS[sessionStore.user.role] : ''))

const menuItems = computed<DropdownMenuItem[][]>(() => {
  const accountItems: DropdownMenuItem[] = [
    { label: sessionStore.user?.email ?? '', type: 'label' },
    {
      label: t('language.menuItem'),
      icon: 'i-lucide-languages',
      onSelect: () => void setLocale(locale.value === 'ur' ? 'en' : 'ur'),
    },
    { label: t('tour.replay'), icon: 'i-lucide-map', onSelect: () => void tour.start() },
    { label: t('account.signOut'), icon: 'i-lucide-log-out', onSelect: () => void $auth.signOut() },
  ]
  if (!isMockMode) return [accountItems]
  const switchItems: DropdownMenuItem[] = MOCK_USERS.map(mockUser => ({
    label: ROLE_LABELS[mockUser.role],
    description: mockUser.fullName,
    type: 'checkbox',
    checked: sessionStore.user?.id === mockUser.id,
    onSelect: () => sessionStore.setSession(mockUser, null),
  }))
  return [[{ label: t('account.demoRole'), type: 'label' }, ...switchItems], accountItems]
})
</script>

<template>
  <UDropdownMenu
    v-if="sessionStore.user"
    :items="menuItems"
    :content="isTopbar ? { align: 'end', side: 'bottom', sideOffset: 6 } : { align: 'start', side: 'top', sideOffset: 6 }"
    :ui="{ content: 'min-w-56' }"
  >
    <button
      type="button"
      :aria-label="$t('account.menu', { name: sessionStore.user.fullName, role: roleLabel })"
      class="flex items-center gap-2.5 rounded-md px-2 py-1.5 text-start transition-colors hover:bg-white/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white/70"
      :class="isTopbar ? '-me-2' : 'w-full'"
    >
      <span
        class="flex size-7 shrink-0 items-center justify-center rounded-md bg-white/12 text-xs font-semibold text-white"
        aria-hidden="true"
      >
        {{ getInitials(sessionStore.user.fullName) }}
      </span>
      <span
        class="min-w-0 flex-1 leading-tight"
        :class="isTopbar && 'hidden sm:block'"
      >
        <span class="block truncate text-sm font-medium text-white">{{ sessionStore.user.fullName }}</span>
        <span class="block truncate text-xs text-petrol-200">{{ roleLabel }}</span>
      </span>
      <UIcon
        name="i-lucide-chevrons-up-down"
        class="size-4 text-petrol-200"
      />
    </button>
  </UDropdownMenu>
</template>
