<script setup lang="ts">
import { API_ROUTES } from '~/constants/apiRoutes'
import { PRODUCT_IMPORT_COLUMNS, PRODUCT_IMPORT_EXAMPLE_ROW, PRODUCT_IMPORT_MAX_BYTES } from '~/constants/productImport'
import type { ProductImportResult } from '~/types/product'
import { toApiError } from '~/utils/apiError'

const { t } = useI18n()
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
  if (!file.name.toLowerCase().endsWith('.csv')) return t('import.chooseCsv')
  if (file.size > PRODUCT_IMPORT_MAX_BYTES) return t('import.tooLarge', { mb: PRODUCT_IMPORT_MAX_BYTES / 1024 / 1024 })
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
    :title="$t('import.title')"
    :description="$t('import.description')"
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
              {{ $t('import.added') }}
            </dt>
            <dd class="figure mt-0.5 text-xl font-semibold text-highlighted">
              {{ result.createdCount }}
            </dd>
          </div>
          <div class="px-3 py-2.5">
            <dt class="eyebrow">
              {{ $t('import.updated') }}
            </dt>
            <dd class="figure mt-0.5 text-xl font-semibold text-highlighted">
              {{ result.updatedCount }}
            </dd>
          </div>
          <div class="px-3 py-2.5">
            <dt class="eyebrow">
              {{ $t('import.skipped') }}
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
          :title="translatePlural('import.imported', appliedCount)"
        />

        <div v-else>
          <p class="mb-2 text-sm text-default">
            {{ $t('import.fixRows') }}
          </p>
          <div class="max-h-64 overflow-y-auto rounded-md border border-default">
            <table class="w-full text-sm">
              <thead class="sticky top-0 bg-[#fafaf7] text-xs text-muted">
                <tr>
                  <th
                    scope="col"
                    class="h-8 px-3 text-start font-medium"
                  >
                    {{ $t('import.row') }}
                  </th>
                  <th
                    scope="col"
                    class="h-8 px-3 text-start font-medium"
                  >
                    SKU
                  </th>
                  <th
                    scope="col"
                    class="h-8 px-3 text-start font-medium"
                  >
                    {{ $t('import.problem') }}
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
            {{ $t('import.showingFirst', { shown: MAX_VISIBLE_ERRORS, total: result.errors.length }) }}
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
          :title="$t('import.failed')"
          :description="uploadError"
        />

        <UFileUpload
          v-model="selectedFile"
          accept=".csv,text/csv"
          :label="$t('import.drop')"
          :description="$t('import.browse')"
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
              {{ $t('import.requiredColumns') }}
            </p>
            <UButton
              size="xs"
              color="neutral"
              variant="link"
              icon="i-lucide-download"
              :label="$t('import.template')"
              class="-me-2"
              @click="downloadTemplate"
            />
          </div>
          <p class="mt-1 font-mono text-xs leading-relaxed break-words text-default">
            {{ PRODUCT_IMPORT_COLUMNS.join(', ') }}
          </p>
          <p class="mt-1.5 text-xs text-muted">
            {{ $t('import.pricesNote') }}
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
            :label="$t('import.another')"
            @click="importAnother"
          />
          <UButton
            :label="$t('import.done')"
            @click="close"
          />
        </template>
        <template v-else>
          <UButton
            color="neutral"
            variant="ghost"
            :label="$t('common.cancel')"
            @click="close"
          />
          <UButton
            icon="i-lucide-upload"
            :label="$t('import.import')"
            :loading="isUploading"
            :disabled="!canUpload"
            @click="upload"
          />
        </template>
      </div>
    </template>
  </UModal>
</template>
