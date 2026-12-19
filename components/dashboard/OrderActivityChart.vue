<script setup lang="ts">
import type { OrderActivityPoint } from '~/types/dashboard'

const props = defineProps<{
  points: OrderActivityPoint[]
}>()

const activeIndex = ref<number | null>(null)

/** Rounds the axis maximum up to a readable step so gridlines land on whole numbers. */
function getNiceMax(value: number): number {
  const step = value <= 10 ? 2 : 5
  return Math.max(step, Math.ceil(value / step) * step)
}

const axisMax = computed(() => getNiceMax(Math.max(...props.points.map(point => point.orderCount), 0)))
const gridValues = computed(() => [axisMax.value, axisMax.value / 2, 0])
const totalOrders = computed(() => props.points.reduce((sum, point) => sum + point.orderCount, 0))
const lastIndex = computed(() => props.points.length - 1)
const activePoint = computed(() => (activeIndex.value === null ? null : props.points[activeIndex.value] ?? null))

function getBarHeight(point: OrderActivityPoint): string {
  return `${(point.orderCount / axisMax.value) * 100}%`
}

function getDayLabel(index: number, point: OrderActivityPoint): string {
  return index === lastIndex.value ? 'Today' : formatWeekday(point.date)
}

/** Today is emphasised; past days recede as context. Hover/focus darkens any bar. */
function getBarClass(index: number): string {
  if (activeIndex.value === index) return 'bg-petrol-600'
  return index === lastIndex.value ? 'bg-petrol-500' : 'bg-petrol-300'
}

function getTooltipLeft(index: number): string {
  return `${((index + 0.5) / props.points.length) * 100}%`
}

function getPointDescription(point: OrderActivityPoint): string {
  return `${formatCalendarDay(point.date)}: ${point.orderCount} orders, PKR ${formatNumber(point.confirmedValue)} confirmed`
}
</script>

<template>
  <SectionPanel
    title="Order activity"
    :meta="`${formatNumber(totalOrders)} orders · last 7 days`"
  >
    <div class="flex gap-2">
      <!-- Y axis -->
      <div
        class="figure flex h-36 w-5 shrink-0 flex-col justify-between text-right text-[11px] leading-none text-muted"
        aria-hidden="true"
      >
        <span
          v-for="value in gridValues"
          :key="value"
          class="-translate-y-1/2 first:translate-y-0 last:translate-y-0"
        >{{ value }}</span>
      </div>

      <div class="min-w-0 flex-1">
        <div
          class="relative h-36"
          @mouseleave="activeIndex = null"
        >
          <!-- Recessive gridlines; baseline is solid -->
          <div
            class="pointer-events-none absolute inset-0 flex flex-col justify-between"
            aria-hidden="true"
          >
            <span class="border-t border-dashed border-(--ui-border-muted)" />
            <span class="border-t border-dashed border-(--ui-border-muted)" />
            <span class="border-t border-ink-300" />
          </div>

          <ol
            class="absolute inset-0 flex items-end gap-2"
            aria-label="Orders per day, last 7 days"
          >
            <li
              v-for="(point, index) in points"
              :key="point.date"
              class="relative flex h-full flex-1 items-end justify-center"
            >
              <!-- Hit target spans the full column height, larger than the bar itself -->
              <button
                type="button"
                class="absolute inset-0 rounded-sm focus-visible:outline-2 focus-visible:outline-primary"
                :aria-label="getPointDescription(point)"
                @mouseenter="activeIndex = index"
                @focus="activeIndex = index"
                @blur="activeIndex = null"
              />
              <span
                v-if="index === lastIndex"
                class="figure pointer-events-none absolute text-xs font-medium text-highlighted"
                :style="{ bottom: `calc(${getBarHeight(point)} + 4px)` }"
                aria-hidden="true"
              >{{ point.orderCount }}</span>
              <span
                class="pointer-events-none w-full max-w-7 rounded-t-[4px] transition-colors"
                :class="getBarClass(index)"
                :style="{ height: getBarHeight(point) }"
                aria-hidden="true"
              />
            </li>
          </ol>

          <div
            v-if="activePoint && activeIndex !== null"
            class="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md bg-ink-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-md"
            :style="{ left: getTooltipLeft(activeIndex) }"
            role="status"
          >
            <p class="font-medium">
              {{ formatCalendarDay(activePoint.date) }}
            </p>
            <p class="figure text-ink-200">
              {{ activePoint.orderCount }} orders · PKR {{ formatNumber(activePoint.confirmedValue) }} confirmed
            </p>
          </div>
        </div>

        <!-- X axis -->
        <div
          class="mt-2 flex gap-2 text-[11px] text-muted"
          aria-hidden="true"
        >
          <span
            v-for="(point, index) in points"
            :key="point.date"
            class="flex-1 text-center"
            :class="index === lastIndex && 'font-medium text-highlighted'"
          >{{ getDayLabel(index, point) }}</span>
        </div>
      </div>
    </div>

    <!-- Table view for assistive technology (wrapped: tables ignore sr-only's 1px width) -->
    <div class="sr-only">
      <table>
        <caption>Orders per day, last 7 days</caption>
        <thead>
          <tr>
            <th scope="col">
              Day
            </th>
            <th scope="col">
              Orders
            </th>
            <th scope="col">
              Confirmed value (PKR)
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="point in points"
            :key="point.date"
          >
            <td>{{ formatCalendarDay(point.date) }}</td>
            <td>{{ point.orderCount }}</td>
            <td>{{ formatNumber(point.confirmedValue) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </SectionPanel>
</template>
