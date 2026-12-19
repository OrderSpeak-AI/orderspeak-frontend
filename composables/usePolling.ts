/**
 * Runs a task on an interval while the tab is visible. Skips a tick if the previous
 * run is still in flight, and runs immediately when the tab becomes visible again.
 * MVP fallback until a real-time channel (SSE / WebSocket / Supabase Realtime) is agreed.
 */
export function usePolling(task: () => Promise<void>, intervalMs: number) {
  let timerId: ReturnType<typeof setInterval> | null = null
  const isRunning = ref(false)

  async function runTask() {
    if (isRunning.value || document.hidden) return
    isRunning.value = true
    try {
      await task()
    }
    finally {
      isRunning.value = false
    }
  }

  function handleVisibilityChange() {
    if (!document.hidden) void runTask()
  }

  onMounted(() => {
    timerId = setInterval(() => void runTask(), intervalMs)
    document.addEventListener('visibilitychange', handleVisibilityChange)
  })

  onBeforeUnmount(() => {
    if (timerId) clearInterval(timerId)
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  })

  return { isRunning }
}
