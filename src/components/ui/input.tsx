import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// 16px at least, or iOS zooms into the field
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn('h-11 w-full rounded-row bg-surface px-3 text-item placeholder:text-ink3', className)} {...props} />
}
