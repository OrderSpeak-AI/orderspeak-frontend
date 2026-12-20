<script setup lang="ts">
/**
 * Brand side of the sign-in page: tagline, a sample voice note turning into a checked
 * order (from the PRD example), and the market illustration. Sample content, not live data.
 */
const WAVEFORM = [3, 5, 4, 7, 5, 9, 6, 11, 7, 5, 8, 12, 9, 6, 10, 14, 8, 5, 7, 11, 6, 9, 13, 7, 5, 8, 10, 6, 4, 7, 9, 5, 3, 6, 8, 4] as const
</script>

<template>
  <section
    class="relative isolate flex flex-col overflow-hidden bg-brand-night text-white"
    aria-labelledby="auth-tagline"
  >
    <div class="flex items-center gap-2.5">
      <AppLogo class="size-9 text-mint-300 [&_rect]:!fill-brand-night" />
      <span class="text-xl font-semibold tracking-tight">
        OrderSpeak <span class="text-mint-300">AI</span>
      </span>
    </div>

    <h2
      id="auth-tagline"
      class="mt-6 text-[28px] leading-[1.08] font-bold tracking-tight sm:mt-8 sm:text-4xl xl:text-5xl lg:short:mt-5 xl:short:text-[40px]"
    >
      {{ $t('brand.taglineIn') }}<br>
      <span class="text-mint-300">{{ $t('brand.taglineOut') }}</span>
    </h2>
    <p class="mt-3 hidden max-w-lg text-[15px] leading-relaxed text-mint-100/85 sm:block">
      {{ $t('brand.subtitle') }}
    </p>

    <!-- Sample request → checked order; decorative -->
    <div
      class="relative z-10 mt-7 hidden max-w-xl lg:block short:mt-4"
      aria-hidden="true"
    >
      <div class="max-w-[30rem] rounded-2xl border border-mint-300/40 bg-white/8 px-5 py-4 backdrop-blur-[2px] short:py-3">
        <p class="text-sm font-semibold">
          {{ $t('brand.sample.customer') }}
        </p>
        <div class="mt-2 flex items-center gap-3">
          <span class="flex size-8 shrink-0 items-center justify-center rounded-full bg-mint-300 text-brand-night">
            <svg
              class="ms-0.5 size-3.5"
              viewBox="0 0 12 14"
              fill="currentColor"
            ><path d="M1 1.6v10.8a1 1 0 0 0 1.5.86l9-5.4a1 1 0 0 0 0-1.72l-9-5.4A1 1 0 0 0 1 1.6Z" /></svg>
          </span>
          <span class="flex h-6 flex-1 items-center gap-[3px]">
            <span
              v-for="(height, index) in WAVEFORM"
              :key="index"
              class="w-[3px] rounded-full bg-mint-300"
              :style="{ height: `${height * 1.6}px` }"
            />
          </span>
          <span class="figure text-sm text-mint-100">0:09</span>
        </div>
        <p class="mt-2 text-sm text-mint-100 italic rtl:text-base rtl:not-italic">
          {{ $t('brand.sample.quote') }}
        </p>
      </div>

      <div class="relative ms-6 mt-1 flex items-start xl:ms-10">
        <svg
          class="mt-1 h-16 w-14 shrink-0 text-mint-300 short:h-12 rtl:-scale-x-100"
          viewBox="0 0 56 64"
          fill="none"
        >
          <path
            d="M4 0v44a8 8 0 0 0 8 8h34"
            stroke="currentColor"
            stroke-width="2"
            stroke-dasharray="3 4"
          />
          <path
            d="m44 46 7 6-7 6"
            fill="currentColor"
          />
        </svg>
        <div class="mt-4 w-full max-w-[22rem] rounded-2xl bg-white px-5 py-4 short:mt-2 short:py-3 text-ink-900 shadow-xl shadow-black/25">
          <div class="flex items-center justify-between gap-3">
            <p class="font-semibold">
              {{ $t('brand.sample.summary') }}
            </p>
            <span class="rounded-full bg-ochre-100 px-2.5 py-0.5 text-xs font-medium text-ochre-800">
              {{ $t('orderStatus.ready.label') }}
            </span>
          </div>
          <ul class="mt-3 space-y-1.5 text-sm">
            <li class="flex justify-between gap-3">
              <span>{{ $t('brand.sample.item1') }}</span>
              <span class="figure">6,144</span>
            </li>
            <li class="flex justify-between gap-3">
              <span>{{ $t('brand.sample.item2') }}</span>
              <span class="figure">3,270</span>
            </li>
          </ul>
          <div class="mt-3 flex justify-between border-t border-ink-200 pt-2.5 font-semibold">
            <span>{{ $t('common.total') }}</span>
            <span class="figure">{{ formatCurrency(9414) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!--
      Market illustration, anchored to the bottom at full width (height ≈ 29% of the width).
      Small screens: a strip under the tagline. Desktop: the order card overlaps its faded top edge.
    -->
    <img
      src="/images/login-market.webp"
      alt=""
      width="869"
      height="253"
      decoding="async"
      class="pointer-events-none absolute inset-x-0 bottom-0 -z-10 w-full select-none"
    >
    <!-- Reserves room for the strip (minus its faded top and the panel's bottom padding) -->
    <div
      class="h-[22vw] shrink-0 sm:h-[26vw] lg:h-auto lg:min-h-24 lg:flex-1"
      aria-hidden="true"
    />
  </section>
</template>
