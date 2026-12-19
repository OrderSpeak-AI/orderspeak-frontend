<script setup lang="ts">
import { API_ROUTES } from '~/constants/apiRoutes'
import type { Product, ProductUpdatePayload } from '~/types/product'
import { toApiError } from '~/utils/apiError'

/**
 * Sets one product's stock to the counted units on hand. The PATCH contract takes the
 * absolute count (after a physical count), not a delta, so the backend stays the authority
 * on stock. The "change" line is a display hint only and is never sent.
 */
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
  return `${difference > 0 ? '+' : '−'}${formatNumber(Math.abs(difference))} units from the current count`
})

async function review() {
  if (!hasChange.value || countedUnits.value === undefined) return
  const { product } = props
  const units = countedUnits.value
  const isConfirmed = await confirm({
    title: `Set ${product.name} ${product.packSize} to ${formatNumber(units)} units?`,
    description: `This replaces the current count of ${formatNumber(product.stockUnits)} units. Enter everything on hand, not just the new delivery.`,
    confirmLabel: 'Update stock',
  })
  if (!isConfirmed) return

  isSaving.value = true
  errorMessage.value = null
  try {
    const payload: ProductUpdatePayload = { stockUnits: units }
    const updated = await api.patch<Product>(API_ROUTES.product(product.id), { ...payload })
    toast.add({ title: `${updated.name} ${updated.packSize}: ${formatNumber(updated.stockUnits)} units`, color: 'success', icon: 'i-lucide-circle-check' })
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
        {{ product.packSize }} · <span class="font-mono">{{ product.sku }}</span>
      </p>
    </div>

    <dl class="flex items-baseline justify-between border-y border-default py-3 text-sm">
      <dt class="text-muted">
        Currently available
      </dt>
      <dd class="figure font-semibold text-highlighted">
        {{ formatNumber(product.stockUnits) }} units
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
      label="Units on hand after count"
      name="countedUnits"
      :hint="changeLabel ?? undefined"
      :error="countedUnits !== undefined && !isValidCount ? 'Enter a whole number, 0 or more.' : undefined"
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
        label="Review stock update"
        :loading="isSaving"
        :disabled="!hasChange"
        @click="review"
      />
      <UButton
        block
        color="neutral"
        variant="ghost"
        label="Cancel"
        @click="emit('close')"
      />
    </div>

    <p class="text-xs text-muted">
      Prices are edited in the
      <NuxtLink
        :to="{ path: '/products', query: { search: product.sku } }"
        class="font-medium text-highlighted underline"
      >catalogue</NuxtLink>.
    </p>
  </div>
</template>
