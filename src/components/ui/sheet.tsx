import * as SheetPrimitive from '@radix-ui/react-dialog'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export const Sheet = SheetPrimitive.Root
export const SheetTitle = SheetPrimitive.Title
export const SheetClose = SheetPrimitive.Close

const SIDE = {
  bottom: 'inset-x-0 bottom-0 mx-auto max-w-[430px] rounded-t-sheet px-6 pt-2 data-[state=open]:animate-up data-[state=closed]:animate-up-out',
  top: 'inset-x-2 top-[max(8px,env(safe-area-inset-top))] mx-auto max-w-[414px] rounded-sheet px-4 pb-4.5 pt-6 data-[state=open]:animate-down data-[state=closed]:animate-down-out',
}

export function SheetContent({ side = 'bottom', className, children, ...props }: ComponentProps<typeof SheetPrimitive.Content> & { side?: keyof typeof SIDE }) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-scrim data-[state=open]:animate-fade data-[state=closed]:animate-fade-out" />
      <SheetPrimitive.Content
        aria-describedby={undefined}
        className={cn('fixed z-50 flex max-h-[92dvh] flex-col gap-5.5 overflow-y-auto overscroll-contain bg-sheet text-ink shadow-float', SIDE[side], className)}
        {...props}
      >
        {children}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}
