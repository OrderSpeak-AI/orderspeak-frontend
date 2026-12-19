<script setup lang="ts">
import { API_ROUTES } from '~/constants/apiRoutes'
import { PRODUCT_IMPORT_COLUMNS, PRODUCT_IMPORT_EXAMPLE_ROW, PRODUCT_IMPORT_MAX_BYTES } from '~/constants/productImport'
import type { ProductImportResult } from '~/types/product'
import { toApiError } from '~/utils/apiError'

const emit = defineEmits<{
  imported: [result: ProductImportResult]
}>()

const isOpen = defineModel<boolean>('open', { required: true })

const api = useApi()

const MAX_VISIBLE_ERRORS = 50

const selectedFile = ref<File | null>(null)
const isUploading = ref(false)
const uploadError = ref<string | null>(null)
const result = ref<ProductImportResult | null>(null)

watch(isOpen, (open) => {
  if (!open) return
  selectedFile.value = null
  uploadError.value = null
  result.value = null
})

const fileError = computed(() => {
  const file = selectedFile.value
  if (!file) return null
  if (!file.name.toLowerCase().endsWith('.csv')) return 'Choose a .csv file.'
  if (file.size > PRODUCT_IMPORT_MAX_BYTES) return `File is larger than ${PRODUCT_IMPORT_MAX_BYTES / 1024 / 1024} MB.`
  return null
})

const canUpload = computed(() => Boolean(selectedFile.value && !fileError.value && !isUploading.value))
const appliedCount = computed(() => (result.value ? result.value.createdCount + result.value.updatedCount : 0))

function downloadTemplate() {
  const csv = `${PRODUCT_IMPORT_COLUMNS.join(',')}\n${PRODUCT_IMPORT_COLUMNS.map(column => PRODUCT_IMPORT_EXAMPLE_ROW[column]).join(',')}\n`
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'orderspeak-products-template.csv'
  anchor.click()
  URL.revokeObjectURL(url)
}

async function upload() {
  const file = selectedFile.value
  if (!file || !canUpload.value) return
  isUploading.value = true
  uploadError.value = null
  try {
    const formData = new FormData()
    formData.append('file', file)
    result.value = await api.post<ProductImportResult>(API_ROUTES.productImport, formData)
    emit('imported', result.value)
  }
  catch (error) {
    uploadError.value = toApiError(error).message
  }
  finally {
    isUploading.value = false
  }
}

function importAnother() {
  selectedFile.value = null
  result.value = null
}

function close() {
  isOpen.value = false
}
</script>

<template>
  <UModal
    v-model:open="isOpen"
    title="Import catalogue"
    description="Upload a CSV to add products or update prices and stock. Rows are matched by SKU."
    :ui="{ content: 'max-w-xl' }"
  >
    <template #body>
      <!-- Result -->
      <div
        v-if="result"
        class="space-y-4"
      >
        <dl class="grid grid-cols-3 divide-x divide-default rounded-md border border-default">
          <div class="px-3 py-2.5">
            <dt class="eyebrow">
              Added
            </dt>
            <dd class="figure mt-0.5 text-xl font-semibold text-highlighted">
              {{ result.createdCount }}
            </dd>
          </div>
          <div class="px-3 py-2.5">
            <dt class="eyebrow">
              Updated
            </dt>
            <dd class="figure mt-0.5 text-xl font-semibold text-highlighted">
              {{ result.updatedCount }}
            </dd>
          </div>
          <div class="px-3 py-2.5">
            <dt class="eyebrow">
              Skipped
            </dt>
            <dd
              class="figure mt-0.5 text-xl font-semibold"
              :class="result.skippedCount > 0 ? 'text-brick-700' : 'text-highlighted'"
            >
              {{ result.skippedCount }}
            </dd>
          </div>
        </dl>

        <UAlert
          v-if="result.errors.length === 0"
          color="success"
          variant="subtle"
          icon="i-lucide-circle-check"
          :title="`${appliedCount} ${appliedCount === 1 ? 'product' : 'products'} imported`"
        />

        <div v-else>
          <p class="mb-2 text-sm text-default">
            Fix these rows in your file and import it again. Rows without errors were already saved.
          </p>
          <div class="max-h-64 overflow-y-auto rounded-md border border-default">
            <table class="w-full text-sm">
              <thead class="sticky top-0 bg-[#fafaf7] text-xs text-muted">
                <tr>
                  <th
                    scope="col"
                    class="h-8 px-3 text-left font-medium"
                  >
                    Row
                  </th>
                  <th
                    scope="col"
                    class="h-8 px-3 text-left font-medium"
                  >
                    SKU
                  </th>
                  <th
                    scope="col"
                    class="h-8 px-3 text-left font-medium"
                  >
                    Problem
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-(--ui-border-muted)">
                <tr
                  v-for="rowError in result.errors.slice(0, MAX_VISIBLE_ERRORS)"
                  :key="`${rowError.row}-${rowError.message}`"
                >
                  <td class="figure px-3 py-2 text-muted">
                    {{ rowError.row }}
                  </td>
                  <td class="px-3 py-2 font-mono text-xs">
                    {{ rowError.sku ?? '—' }}
                  </td>
                  <td class="px-3 py-2 text-brick-700">
                    {{ rowError.message }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p
            v-if="result.errors.length > MAX_VISIBLE_ERRORS"
            class="mt-1.5 text-xs text-muted"
          >
            Showing the first {{ MAX_VISIBLE_ERRORS }} of {{ result.errors.length }} problems.
          </p>
        </div>
      </div>

      <!-- Upload -->
      <div
        v-else
        class="space-y-4"
      >
        <UAlert
          v-if="uploadError"
          color="error"
          variant="subtle"
          icon="i-lucide-circle-alert"
          title="Import failed"
          :description="uploadError"
        />

        <UFileUpload
          v-model="selectedFile"
          accept=".csv,text/csv"
          label="Drop a CSV file here"
          description="or click to browse · up to 2 MB"
          icon="i-lucide-file-spreadsheet"
          layout="list"
          class="w-full"
          :ui="{ base: 'min-h-36' }"
        />
        <p
          v-if="fileError"
          class="text-sm text-brick-700"
          role="alert"
        >
          {{ fileError }}
        </p>

        <div class="rounded-md bg-[#fafaf7] px-3 py-2.5">
          <div class="flex items-center justify-between gap-3">
            <p class="eyebrow">
              Required columns
            </p>
            <UButton
              size="xs"
              color="neutral"
              variant="link"
              icon="i-lucide-download"
              label="Template"
              class="-me-2"
              @click="downloadTemplate"
            />
          </div>
          <p class="mt-1 font-mono text-xs leading-relaxed break-words text-default">
            {{ PRODUCT_IMPORT_COLUMNS.join(', ') }}
          </p>
          <p class="mt-1.5 text-xs text-muted">
            Prices in PKR. Stock is the total number of units on hand.
          </p>
        </div>
      </div>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <template v-if="result">
          <UButton
            color="neutral"
            variant="ghost"
            label="Import another file"
            @click="importAnother"
          />
          <UButton
            label="Done"
            @click="close"
          />
        </template>
        <template v-else>
          <UButton
            color="neutral"
            variant="ghost"
            label="Cancel"
            @click="close"
          />
          <UButton
            icon="i-lucide-upload"
            label="Import"
            :loading="isUploading"
            :disabled="!canUpload"
            @click="upload"
          />
        </template>
      </div>
    </template>
  </UModal>
</template>
