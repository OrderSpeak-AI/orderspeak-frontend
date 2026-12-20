<script setup lang="ts">
import { API_ROUTES } from '~/constants/apiRoutes'
import type { Product, ProductUpdatePayload } from '~/types/product'
import { toApiError } from '~/utils/apiError'

/**
 * Sets one product's stock to the counted units on hand. The PATCH contract takes the
 * absolute count (after a physical count), not a delta, so the backend stays the authority
 * on stock. The "change" line is a display hint only and is never sent.
 */
const { t } = useI18n()
const props = defineProps<{
  product: Product
}>()

const emit = defineEmits<{
  saved: [product: Product]
  close: []
}>()

const api = useApi()
const toast = useToast()
const { confirm } = useConfirmDialog()

const countedUnits = ref<number | undefined>(props.product.stockUnits)
const isSaving = ref(false)
const errorMessage = ref<string | null>(null)

watch(() => props.product, (product) => {
  countedUnits.value = product.stockUnits
  errorMessage.value = null
})

const isValidCount = computed(() =>
  countedUnits.value !== undefined && Number.isInteger(countedUnits.value) && countedUnits.value >= 0,
)
const hasChange = computed(() => isValidCount.value && countedUnits.value !== props.product.stockUnits)
const changeLabel = computed(() => {
  if (!hasChange.value || countedUnits.value === undefined) return null
  const difference = countedUnits.value - props.product.stockUnits
  return t('stock.changeHint', { change: `${difference > 0 ? '+' : '−'}${formatNumber(Math.abs(difference))}` })
})

async function review() {
  if (!hasChange.value || countedUnits.value === undefined) return
  const { product } = props
  const units = countedUnits.value
  const isConfirmed = await confirm({
    title: t('stock.confirmTitle', { name: `${product.name} ${product.packSize}`, units: formatNumber(units) }),
    description: t('stock.confirmDescription', { current: formatNumber(product.stockUnits) }),
    confirmLabel: t('stock.update'),
  })
  if (!isConfirmed) return

  isSaving.value = true
  errorMessage.value = null
  try {
    const payload: ProductUpdatePayload = { stockUnits: units }
    const updated = await api.patch<Product>(API_ROUTES.product(product.id), { ...payload })
    toast.add({ title: t('stock.savedToast', { name: `${updated.name} ${updated.packSize}`, units: formatNumber(updated.stockUnits) }), color: 'success', icon: 'i-lucide-circle-check' })
    emit('saved', updated)
  }
  catch (error) {
    errorMessage.value = toApiError(error).message
  }
  finally {
    isSaving.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div>
      <p class="text-lg font-semibold text-highlighted">
        {{ product.name }}
      </p>
      <p class="text-sm text-muted">
        <span dir="ltr">{{ product.packSize }}</span> · <span class="font-mono">{{ product.sku }}</span>
      </p>
    </div>

    <dl class="flex items-baseline justify-between border-y border-default py-3 text-sm">
      <dt class="text-muted">
        {{ $t('stock.currentlyAvailable') }}
      </dt>
      <dd class="figure font-semibold text-highlighted">
        {{ translatePlural('units.unit', product.stockUnits) }}
      </dd>
    </dl>

    <UAlert
      v-if="errorMessage"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :description="errorMessage"
    />

    <UFormField
      :label="$t('stock.countLabel')"
      name="countedUnits"
      :hint="changeLabel ?? undefined"
      :error="countedUnits !== undefined && !isValidCount ? $t('stock.countInvalid') : undefined"
    >
      <UInputNumber
        v-model="countedUnits"
        :min="0"
        :step="1"
        size="lg"
        class="w-full"
      />
    </UFormField>

    <div class="flex flex-col gap-2">
      <UButton
        block
        size="lg"
        :label="$t('stock.review')"
        :loading="isSaving"
        :disabled="!hasChange"
        @click="review"
      />
      <UButton
        block
        color="neutral"
        variant="ghost"
        :label="$t('common.cancel')"
        @click="emit('close')"
      />
    </div>

    <p class="text-xs text-muted">
      <i18n-t
        keypath="stock.pricesNote"
        scope="global"
      >
        <template #catalogue>
          <NuxtLink
            :to="{ path: '/products', query: { search: product.sku } }"
            class="font-medium text-highlighted underline"
          >{{ $t('stock.catalogue') }}</NuxtLink>
        </template>
      </i18n-t>
    </p>
  </div>
</template>
