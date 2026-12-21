import type { Driver, DriveStep, Side } from 'driver.js'
import { ROLES, type UserRole } from '~/constants/roles'
import { useSessionStore } from '~/stores/session'

/**
 * Guided tour of the dashboard, built on driver.js (MIT).
 *
 * The tour runs across pages: each step names the page it belongs to and a
 * `data-tour="…"` element to highlight. Steps whose element is not on screen
 * (for example the draft panel on a phone) are skipped. Completion is remembered
 * per user in localStorage, so the tour starts once on the dashboard and can be
 * replayed any time from the account menu.
 */

interface TourStep {
  /** i18n key under `tour.steps` */
  id: string
  path: string
  /** `data-tour` value of the element to highlight; none shows a centred card */
  target?: string
  roles?: UserRole[]
  side?: Side
  /** Runs after navigation, before the element is looked up */
  prepare?: () => Promise<void> | void
}

const STORAGE_KEY_PREFIX = 'orderspeak:tour-seen:v1:'
const TARGET_TIMEOUT_MS = 5000
/** An element that is rendered but still hidden after this long is hidden by the layout (e.g. on a phone). */
const HIDDEN_GRACE_MS = 600

const isRunning = ref(false)
let activeDriver: Driver | null = null

function findTarget(name: string): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)
  for (const element of candidates) {
    if (element.getClientRects().length > 0) return element
  }
  return null
}

/** Waits for the element to load; gives up quickly when it is rendered but hidden at this screen size. */
async function waitForTarget(name: string): Promise<HTMLElement | null> {
  const startedAt = Date.now()
  while (Date.now() - startedAt < TARGET_TIMEOUT_MS) {
    const element = findTarget(name)
    if (element) return element
    const isRenderedButHidden = document.querySelector(`[data-tour="${name}"]`) !== null
    if (isRenderedButHidden && Date.now() - startedAt > HIDDEN_GRACE_MS) return null
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  return null
}

function storageKey(userId: string): string {
  return `${STORAGE_KEY_PREFIX}${userId}`
}

export function useProductTour() {
  const router = useRouter()
  const sessionStore = useSessionStore()
  const { t } = useI18n()

  /** Opens the first conversation so the thread and draft steps have something to show. */
  async function openFirstConversation() {
    if (router.currentRoute.value.query.conversation) return
    await waitForTarget('inbox-list')
    const link = document.querySelector<HTMLAnchorElement>('[data-tour="inbox-list"] a[href*="conversation="]')
    if (link) await router.push(link.getAttribute('href') ?? '/inbox')
  }

  const allSteps: TourStep[] = [
    { id: 'welcome', path: '/' },
    { id: 'navigation', path: '/', target: 'main-nav', side: 'bottom' },
    { id: 'stats', path: '/', target: 'dashboard-stats', side: 'bottom' },
    { id: 'requests', path: '/', target: 'dashboard-requests', roles: [ROLES.OrderClerk] },
    { id: 'stockLevels', path: '/', target: 'dashboard-stock', roles: [ROLES.InventoryManager] },
    { id: 'inboxList', path: '/inbox', target: 'inbox-list', side: 'right' },
    { id: 'inboxThread', path: '/inbox', target: 'inbox-thread', prepare: openFirstConversation },
    { id: 'inboxReply', path: '/inbox', target: 'inbox-reply', side: 'top', prepare: openFirstConversation },
    { id: 'inboxDraft', path: '/inbox', target: 'inbox-draft', side: 'left', prepare: openFirstConversation },
    { id: 'orderFilters', path: '/orders', target: 'orders-filters', side: 'bottom' },
    { id: 'orderList', path: '/orders', target: 'orders-list', side: 'top' },
    { id: 'productsView', path: '/products', target: 'products-list', side: 'top', roles: [ROLES.OrderClerk] },
    { id: 'productsEdit', path: '/products', target: 'products-list', side: 'top', roles: [ROLES.InventoryManager] },
    { id: 'productsImport', path: '/products', target: 'products-import', side: 'bottom', roles: [ROLES.InventoryManager] },
    { id: 'customers', path: '/customers', target: 'customers-list', side: 'top' },
    { id: 'language', path: '/customers', target: 'locale-switch', side: 'bottom' },
    { id: 'account', path: '/customers', target: 'account-menu', side: 'bottom' },
    { id: 'done', path: '/' },
  ]

  function hasSeenTour(): boolean {
    const userId = sessionStore.user?.id
    if (!userId) return true
    try {
      return localStorage.getItem(storageKey(userId)) !== null
    }
    catch {
      return true
    }
  }

  function markTourSeen() {
    const userId = sessionStore.user?.id
    if (!userId) return
    try {
      localStorage.setItem(storageKey(userId), new Date().toISOString())
    }
    catch {
      // Private mode or full storage: the tour simply shows again next time.
    }
  }

  function finish() {
    markTourSeen()
    isRunning.value = false
    const tour = activeDriver
    activeDriver = null
    tour?.destroy()
  }

  async function start() {
    const role = sessionStore.user?.role
    if (!role || isRunning.value) return
    isRunning.value = true

    const steps = allSteps.filter(step => !step.roles || step.roles.includes(role))
    const { driver } = await import('driver.js')
    await import('driver.js/dist/driver.css')

    const driveSteps: DriveStep[] = steps.map(step => ({
      element: step.target ? () => findTarget(step.target!) ?? document.body : undefined,
      popover: {
        title: t(`tour.steps.${step.id}.title`),
        description: t(`tour.steps.${step.id}.body`),
        side: step.side,
        align: 'start',
      },
    }))

    let isMoving = false
    /** Navigates to the step's page, waits for its element, and skips steps that are not on screen. */
    async function goTo(index: number, direction: 1 | -1): Promise<void> {
      if (!activeDriver) return
      if (index >= steps.length) return finish()
      if (index < 0) return
      const step = steps[index]!
      if (router.currentRoute.value.path !== step.path) await router.push(step.path)
      await step.prepare?.()
      if (step.target && !(await waitForTarget(step.target))) return goTo(index + direction, direction)
      if (!activeDriver) return
      if (activeDriver.isActive()) activeDriver.moveTo(index)
      else activeDriver.drive(index)
    }

    async function move(direction: 1 | -1) {
      if (isMoving || !activeDriver) return
      isMoving = true
      try {
        await goTo((activeDriver.getActiveIndex() ?? 0) + direction, direction)
      }
      finally {
        isMoving = false
      }
    }

    activeDriver = driver({
      steps: driveSteps,
      showProgress: true,
      progressText: '{{current}} / {{total}}',
      nextBtnText: t('tour.next'),
      prevBtnText: t('tour.back'),
      doneBtnText: t('tour.done'),
      popoverClass: 'orderspeak-tour',
      overlayColor: '#0b2626',
      overlayOpacity: 0.55,
      stagePadding: 6,
      stageRadius: 8,
      smoothScroll: true,
      disableActiveInteraction: true,
      onNextClick: () => void move(1),
      onPrevClick: () => void move(-1),
      // Close button, Escape and clicks on the backdrop all end the tour and count as seen.
      onDestroyStarted: () => finish(),
    })

    await goTo(0, 1)
  }

  return { start, hasSeenTour, isRunning: readonly(isRunning) }
}
