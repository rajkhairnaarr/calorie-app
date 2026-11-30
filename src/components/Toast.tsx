import { toast } from 'sonner'

export type ToastData = { text: string; undo?: () => void }

/** Shows one message at a time; null clears it. */
export function showToast(data: ToastData | null) {
  toast.dismiss()
  if (data) toast(data.text, { duration: 10_000, action: data.undo && { label: 'Undo', onClick: data.undo } })
}
