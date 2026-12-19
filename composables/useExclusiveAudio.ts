let activeAudio: HTMLAudioElement | null = null

/** Ensures only one voice note plays at a time across the app. */
export function useExclusiveAudio() {
  function claimPlayback(audio: HTMLAudioElement) {
    if (activeAudio && activeAudio !== audio) activeAudio.pause()
    activeAudio = audio
  }

  function releasePlayback(audio: HTMLAudioElement) {
    if (activeAudio === audio) activeAudio = null
  }

  return { claimPlayback, releasePlayback }
}
