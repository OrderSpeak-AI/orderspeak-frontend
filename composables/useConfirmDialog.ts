import ConfirmDialog from '~/components/common/ConfirmDialog.vue'

export interface ConfirmDialogOptions {
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  isDestructive?: boolean
}

/** Opens a confirmation modal and resolves to true only when the user confirms. */
export function useConfirmDialog() {
  const overlay = useOverlay()
  const modal = overlay.create(ConfirmDialog)

  async function confirm(options: ConfirmDialogOptions): Promise<boolean> {
    const instance = modal.open(options)
    const isConfirmed = await instance.result
    return isConfirmed === true
  }

  return { confirm }
}
