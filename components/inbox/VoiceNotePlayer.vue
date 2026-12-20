<script setup lang="ts">
const { t } = useI18n()
const props = defineProps<{
  audioUrl: string | null
  /** Duration reported by the backend; used until the audio metadata loads */
  durationSeconds: number | null
}>()

const { claimPlayback, releasePlayback } = useExclusiveAudio()

const audioElement = ref<HTMLAudioElement | null>(null)
const isPlaying = ref(false)
const hasError = ref(false)
const currentTime = ref(0)
const loadedDuration = ref<number | null>(null)

const duration = computed(() => loadedDuration.value ?? props.durationSeconds ?? 0)
const isUnavailable = computed(() => !props.audioUrl || hasError.value)
const hasStarted = computed(() => isPlaying.value || currentTime.value > 0)
const progressPercent = computed(() => {
  if (duration.value <= 0) return 0
  return Math.min(100, (currentTime.value / duration.value) * 100)
})
const buttonLabel = computed(() => {
  if (isUnavailable.value) return t('voice.unavailable')
  return isPlaying.value ? t('voice.pause') : t('voice.play')
})

async function togglePlayback() {
  const audio = audioElement.value
  if (!audio || isUnavailable.value) return
  if (!audio.paused) {
    audio.pause()
    return
  }
  claimPlayback(audio)
  try {
    await audio.play()
  }
  catch {
    hasError.value = true
  }
}

function handleTimeUpdate() {
  currentTime.value = audioElement.value?.currentTime ?? 0
}

function handleLoadedMetadata() {
  const metadataDuration = audioElement.value?.duration
  if (metadataDuration && Number.isFinite(metadataDuration)) loadedDuration.value = metadataDuration
}

function handleEnded() {
  isPlaying.value = false
  currentTime.value = 0
}

onBeforeUnmount(() => {
  if (!audioElement.value) return
  audioElement.value.pause()
  releasePlayback(audioElement.value)
})
</script>

<template>
  <div class="flex items-center gap-2.5">
    <button
      type="button"
      class="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-petrol-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-ink-300"
      :aria-label="buttonLabel"
      :title="isUnavailable ? $t('voice.recordingUnavailable') : undefined"
      :disabled="isUnavailable"
      @click="togglePlayback"
    >
      <UIcon
        :name="isPlaying ? 'i-lucide-pause' : 'i-lucide-play'"
        class="size-3.5"
        :class="!isPlaying && 'translate-x-px'"
      />
    </button>

    <div
      class="h-1 w-28 overflow-hidden rounded-full bg-ink-200 sm:w-40"
      role="progressbar"
      :aria-label="$t('voice.progress')"
      :aria-valuenow="Math.round(progressPercent)"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div
        class="h-full rounded-full bg-primary transition-[width] duration-200 ease-linear"
        :style="{ width: `${progressPercent}%` }"
      />
    </div>

    <span class="figure shrink-0 text-xs text-muted">
      <template v-if="hasStarted">{{ formatDuration(currentTime) }} / </template>{{ formatDuration(duration) }}
    </span>

    <audio
      v-if="audioUrl"
      ref="audioElement"
      :src="audioUrl"
      preload="metadata"
      class="hidden"
      @play="isPlaying = true"
      @pause="isPlaying = false"
      @ended="handleEnded"
      @timeupdate="handleTimeUpdate"
      @loadedmetadata="handleLoadedMetadata"
      @error="hasError = true"
    />
  </div>
</template>
