import { useState, type ReactNode } from 'react'
import { Sheet as Root, SheetContent, SheetTitle } from './ui/sheet'

type Props = { label: string; onClose: () => void; from?: 'top' | 'bottom'; children: ReactNode }

/** Callers mount this only while it is needed, so it stays open until its exit animation has played. */
export function Sheet({ label, onClose, from = 'bottom', children }: Props) {
  const [open, setOpen] = useState(true)
  // there is no Radix trigger here, so remember what to give focus back to
  const [opener] = useState(() => document.activeElement as HTMLElement | null)
  return (
    <Root open={open} onOpenChange={setOpen}>
      <SheetContent
        side={from}
        onCloseAutoFocus={(e) => { e.preventDefault(); opener?.focus() }}
        style={from === 'bottom' ? { paddingBottom: 'max(30px, env(safe-area-inset-bottom))' } : undefined}
        onAnimationEnd={(e) => { if (!open && e.target === e.currentTarget) onClose() }}
      >
        <SheetTitle className="sr-only">{label}</SheetTitle>
        {from === 'bottom' && <div aria-hidden className="h-[5px] w-9 shrink-0 self-center rounded-[3px] bg-steady" />}
        {children}
      </SheetContent>
    </Root>
  )
}
