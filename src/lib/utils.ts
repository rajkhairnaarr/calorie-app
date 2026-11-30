import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// without these, tailwind-merge reads `text-row` as a colour and drops it next to `text-ink`
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ['hero', 'display', 'stepper', 'headline', 'number', 'title', 'stat', 'subtitle', 'lead', 'row', 'item', 'eyebrow', 'body', 'small', 'caption', 'micro'] } },
})

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))
