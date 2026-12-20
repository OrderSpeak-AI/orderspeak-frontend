<script setup lang="ts">
/** Toggles between English and Urdu. Shows the other language's own name, as language pickers do. */
withDefaults(defineProps<{
  /** "onDark" for the petrol top bar, "default" for light surfaces */
  tone?: 'default' | 'onDark'
}>(), {
  tone: 'default',
})

const { locale, setLocale, t } = useI18n()

function toggleLocale() {
  void setLocale(locale.value === 'ur' ? 'en' : 'ur')
}
</script>

<template>
  <UButton
    size="sm"
    icon="i-lucide-languages"
    :label="t('language.switchTo')"
    :aria-label="t('language.switchLabel')"
    :lang="locale === 'ur' ? 'en' : 'ur'"
    color="neutral"
    :variant="tone === 'onDark' ? 'ghost' : 'outline'"
    :class="tone === 'onDark' && 'text-white hover:bg-white/10 hover:text-white'"
    @click="toggleLocale"
  />
</template>
