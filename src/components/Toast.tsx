import { useEffect, useState } from 'react'

export type ToastData = { text: string; undo?: () => void }

export function useToast() {
  const [toast, setToast] = useState<ToastData | null>(null)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 10_000)
    return () => clearTimeout(t)
  }, [toast])
  return [toast, setToast] as const
}

export function Toast({ toast, className = 'bottom-[96px]' }: { toast: ToastData; className?: string }) {
  return (
    <div role="status" className={`fixed inset-x-2 z-40 mx-auto flex max-w-[414px] animate-rise items-center gap-3 rounded-card bg-active px-4 py-2 text-small shadow-float ${className}`}>
      <span className="flex-1 py-1.5">{toast.text}</span>
      {toast.undo && <button type="button" className="min-h-11 px-2 font-medium text-lime" onClick={toast.undo}>Undo</button>}
    </div>
  )
}
