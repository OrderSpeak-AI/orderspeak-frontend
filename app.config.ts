/**
 * Nuxt UI component tokens. Brand palettes live in assets/css/main.css.
 * Overrides here are appended after Nuxt UI defaults, so they win on conflict.
 */
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'petrol',
      secondary: 'ochre',
      success: 'leaf',
      info: 'steel',
      warning: 'ochre',
      error: 'brick',
      neutral: 'ink',
    },

    button: {
      slots: {
        base: 'font-medium transition-colors',
      },
      compoundVariants: [
        {
          color: 'primary',
          variant: 'solid',
          class: 'hover:bg-petrol-600 active:bg-petrol-700',
        },
        {
          color: 'neutral',
          variant: 'outline',
          class: 'bg-default ring-default hover:bg-elevated',
        },
      ],
    },

    badge: {
      slots: {
        base: 'font-medium rounded-sm',
      },
    },

    card: {
      slots: {
        root: 'rounded-lg',
        header: 'px-4 py-3 sm:px-4',
        body: 'p-4 sm:p-4',
        footer: 'px-4 py-3 sm:px-4',
      },
    },

    table: {
      slots: {
        th: 'h-9 px-3 py-0 text-xs font-medium text-muted bg-[#fafaf7] border-b border-default',
        td: 'px-3 py-2.5 text-sm text-default whitespace-nowrap',
        tbody: 'divide-y divide-(--ui-border-muted)',
        empty: 'py-8 text-center text-sm text-muted',
      },
    },

    input: {
      slots: {
        base: 'rounded-md',
      },
    },

    select: {
      slots: {
        base: 'rounded-md',
      },
    },

    skeleton: {
      base: 'rounded-md bg-elevated',
    },

    modal: {
      slots: {
        content: 'rounded-lg ring-default shadow-lg',
        title: 'text-base font-semibold',
      },
    },
  },
})
