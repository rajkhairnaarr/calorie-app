import { Toaster as Sonner } from 'sonner'

/** One toaster for the app. `bottom` clears whatever is pinned under the screen. */
export function Toaster({ bottom }: { bottom: number }) {
  return (
    <Sonner
      position="bottom-center"
      offset={{ bottom }}
      mobileOffset={{ bottom, left: 8, right: 8 }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: 'flex w-full items-center gap-3 rounded-card bg-active px-4 py-2 font-sans text-small text-ink shadow-float',
          content: 'flex-1 py-1.5',
          actionButton: 'min-h-11 shrink-0 px-2 font-medium text-accent',
        },
      }}
    />
  )
}
