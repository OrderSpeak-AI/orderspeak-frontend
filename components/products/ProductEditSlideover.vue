<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import { API_ROUTES } from '~/constants/apiRoutes'
import type { Product, ProductUpdatePayload } from '~/types/product'
import { toApiError } from '~/utils/apiError'

type EditableField = keyof Required<ProductUpdatePayload>

const props = defineProps<{
  product: Product | null
}>()

const emit = defineEmits<{
  saved: [product: Product]
}>()

const isOpen = defineModel<boolean>('open', { required: true })

const api = useApi()
const toast = useToast()

const EDITABLE_FIELDS: EditableField[] = ['wholesaleUnitPrice', 'wholesaleCartonPrice', 'retailUnitPrice', 'stockUnits']

const formState = reactive<Record<EditableField, number | undefined>>({
  wholesaleUnitPrice: undefined,
  wholesaleCartonPrice: undefined,
  retailUnitPrice: undefined,
  stockUnits: undefined,
})
const isSaving = ref(false)
const saveError = ref<string | null>(null)

watch(() => [props.product, isOpen.value] as const, ([product, open]) => {
  if (!product || !open) return
  for (const field of EDITABLE_FIELDS) formState[field] = product[field]
  saveError.value = null
}, { immediate: true })

const changes = computed<ProductUpdatePayload>(() => {
  const product = props.product
  if (!product) return {}
  const changed: ProductUpdatePayload = {}
  for (const field of EDITABLE_FIELDS) {
    const value = formState[field]
    if (value !== undefined && value !== product[field]) changed[field] = value
  }
  return changed
})
const hasChanges = computed(() => Object.keys(changes.value).length > 0)

const stockPreview = computed(() => {
  if (!props.product || formState.stockUnits === undefined) return null
  return formatStockBreakdown(formState.stockUnits, props.product.unitsPerCarton)
})

function validate(state: Partial<Record<EditableField, number | undefined>>): FormError[] {
  const errors: FormError[] = []
  for (const field of EDITABLE_FIELDS) {
    const value = state[field]
    if (value === undefined || value === null || Number.isNaN(value)) errors.push({ name: field, message: 'Required' })
    else if (value < 0) errors.push({ name: field, message: 'Cannot be negative' })
  }
  if (state.stockUnits !== undefined && !Number.isInteger(state.stockUnits)) {
    errors.push({ name: 'stockUnits', message: 'Use whole units' })
  }
  return errors
}

async function save() {
  const product = props.product
  if (!product || !hasChanges.value) return
  isSaving.value = true
  saveError.value = null
  try {
    const updated = await api.patch<Product>(API_ROUTES.product(product.id), { ...changes.value })
    emit('saved', updated)
    toast.add({ title: `${updated.name} ${updated.packSize} updated`, color: 'success', icon: 'i-lucide-circle-check' })
    isOpen.value = false
  }
  catch (error) {
    saveError.value = toApiError(error).message
  }
  finally {
    isSaving.value = false
  }
}

function close() {
  isOpen.value = false
}
</script>

<template>
  <USlideover
    v-model:open="isOpen"
    side="right"
    :title="product ? `${product.name} ${product.packSize}` : 'Edit product'"
    :description="product ? `${product.brand} · ${product.sku} · ${product.unitsPerCarton} units per carton` : undefined"
    :ui="{ content: 'max-w-md', body: 'flex flex-col' }"
  >
    <template #body>
      <UForm
        v-if="product"
        id="product-edit-form"
        :state="formState"
        :validate="validate"
        class="flex flex-1 flex-col gap-5"
        @submit="save"
      >
        <UAlert
          v-if="saveError"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          title="Changes not saved"
          :description="saveError"
        />

        <fieldset class="space-y-4">
          <legend class="eyebrow mb-3">
            Prices (PKR)
          </legend>
          <UFormField
            label="Wholesale price per unit"
            name="wholesaleUnitPrice"
          >
            <UInputNumber
              v-model="formState.wholesaleUnitPrice"
              :min="0"
              :format-options="{ maximumFractionDigits: 2 }"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Wholesale price per carton"
            name="wholesaleCartonPrice"
            :hint="`${product.unitsPerCarton} units`"
          >
            <UInputNumber
              v-model="formState.wholesaleCartonPrice"
              :min="0"
              :format-options="{ maximumFractionDigits: 2 }"
              class="w-full"
            />
          </UFormField>
          <UFormField
            label="Retail price per unit"
            name="retailUnitPrice"
          >
            <UInputNumber
              v-model="formState.retailUnitPrice"
              :min="0"
              :format-options="{ maximumFractionDigits: 2 }"
              class="w-full"
            />
          </UFormField>
        </fieldset>

        <fieldset class="space-y-4">
          <legend class="eyebrow mb-3 w-full border-t border-default pt-5">
            Stock
          </legend>
          <UFormField
            label="Units on hand"
            name="stockUnits"
            :help="stockPreview ? `${stockPreview} · enter the counted total, not a change` : undefined"
          >
            <UInputNumber
              v-model="formState.stockUnits"
              :min="0"
              :step="1"
              :format-options="{ maximumFractionDigits: 0 }"
              class="w-full"
            />
          </UFormField>
        </fieldset>

        <p class="mt-auto text-xs text-muted">
          If a change affects an order already sent to a retailer, the backend rechecks it at confirmation and asks the retailer to approve again.
        </p>
      </UForm>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton
          color="neutral"
          variant="ghost"
          label="Cancel"
          @click="close"
        />
        <UButton
          type="submit"
          form="product-edit-form"
          label="Save changes"
          :loading="isSaving"
          :disabled="!hasChanges"
        />
      </div>
    </template>
  </USlideover>
</template>
