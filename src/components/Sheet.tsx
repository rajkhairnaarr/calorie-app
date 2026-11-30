import { useEffect, useRef, type ReactNode } from 'react'

type Props = { label: string; onClose: () => void; from?: 'top' | 'bottom'; children: ReactNode }

/** Native <dialog>: focus trap and Escape come with the platform. */
export function Sheet({ label, onClose, from = 'bottom', children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])
  const place = from === 'top'
    ? 'top-[max(8px,env(safe-area-inset-top))] mx-auto mb-auto w-[calc(100%-16px)] max-w-[414px] rounded-sheet px-4 pb-4.5 pt-6 animate-down'
    : 'mx-auto mb-0 mt-auto w-full max-w-[430px] rounded-t-sheet px-6 pt-2 animate-up'
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 text-ink backdrop:bg-scrim backdrop:animate-fade open:flex open:flex-col"
    >
      <div className={`relative flex max-h-[92dvh] flex-col gap-5.5 overflow-y-auto shadow-float overscroll-contain bg-sheet ${place}`} style={from === 'bottom' ? { paddingBottom: 'max(30px, env(safe-area-inset-bottom))' } : undefined}>
        {from === 'bottom' && <div aria-hidden className="h-[5px] w-9 shrink-0 self-center rounded-[3px] bg-steady" />}
        {children}
      </div>
    </dialog>
  )
}
