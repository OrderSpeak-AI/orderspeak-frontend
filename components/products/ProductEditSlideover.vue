<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import { API_ROUTES } from '~/constants/apiRoutes'
import type { Product, ProductUpdatePayload } from '~/types/product'
import { toApiError } from '~/utils/apiError'

type EditableField = keyof Required<ProductUpdatePayload>

const { t, localeProperties } = useI18n()
const props = defineProps<{
  product: Product | null
}>()

const emit = defineEmits<{
  saved: [product: Product]
}>()

const isOpen = defineModel<boolean>('open', { required: true })

const api = useApi()
const toast = useToast()
// Edit panels open from the reading end: right in English, left in Urdu.
const endSide = computed(() => (localeProperties.value.dir === 'rtl' ? 'left' : 'right'))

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
    if (value === undefined || value === null || Number.isNaN(value)) errors.push({ name: field, message: t('form.required') })
    else if (value < 0) errors.push({ name: field, message: t('form.notNegative') })
  }
  if (state.stockUnits !== undefined && !Number.isInteger(state.stockUnits)) {
    errors.push({ name: 'stockUnits', message: t('form.wholeUnits') })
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
    :side="endSide"
    :title="product ? `${product.name} ${product.packSize}` : $t('products.edit')"
    :description="product ? `${product.brand} · ${product.sku} · ${$t('products.unitsPerCarton', { n: product.unitsPerCarton })}` : undefined"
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
          :title="$t('products.notSaved')"
          :description="saveError"
        />

        <fieldset class="space-y-4">
          <legend class="eyebrow mb-3">
            {{ $t('products.pricesPkr') }}
          </legend>
          <UFormField
            :label="$t('products.wholesaleUnit')"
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
            :label="$t('products.wholesaleCarton')"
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
            :label="$t('products.retailUnit')"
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
            {{ $t('products.stock') }}
          </legend>
          <UFormField
            :label="$t('products.unitsOnHand')"
            name="stockUnits"
            :help="stockPreview ? $t('products.stockHelp', { preview: stockPreview }) : undefined"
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
          {{ $t('products.recheckNote') }}
        </p>
      </UForm>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton
          color="neutral"
          variant="ghost"
          :label="$t('common.cancel')"
          @click="close"
        />
        <UButton
          type="submit"
          form="product-edit-form"
          :label="$t('products.saveChanges')"
          :loading="isSaving"
          :disabled="!hasChanges"
        />
      </div>
    </template>
  </USlideover>
</template>
