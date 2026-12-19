/** Tailwind's xl breakpoint: where the dashboards show a side panel beside the list. */
const WIDE_LAYOUT_QUERY = '(min-width: 80rem)'

/** Reactive "is the side panel shown" flag, so panels only mount (and fetch) when visible. */
export function useWideLayout() {
  const isWide = ref(false)
  let mediaQuery: MediaQueryList | undefined

  function update() {
    isWide.value = mediaQuery?.matches ?? false
  }

  onMounted(() => {
    mediaQuery = window.matchMedia(WIDE_LAYOUT_QUERY)
    update()
    mediaQuery.addEventListener('change', update)
  })
  onBeforeUnmount(() => mediaQuery?.removeEventListener('change', update))

  return isWide
}
