import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// shadcn button in dusk tokens. No transition here: index.css owns the press feedback.
const buttonVariants = cva('inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium disabled:opacity-40', {
  variants: {
    variant: {
      default: 'bg-accent text-onlight',
      outline: 'border border-line2 bg-surface text-ink',
      ring: 'border border-line2',
    },
    size: {
      default: 'h-14 w-full text-[17px]',
      send: 'h-12 w-12 disabled:opacity-50',
      step: 'h-14 w-14 text-[24px] font-normal',
      // drawn 32px; `hit` gives the 44px touch area
      mini: 'hit h-8 w-8',
    },
  },
  defaultVariants: { variant: 'default', size: 'default' },
})

type Props = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }

export function Button({ className, variant, size, asChild = false, ...props }: Props) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
