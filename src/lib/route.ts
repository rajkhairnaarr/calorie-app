import { useSyncExternalStore } from 'react'

export const TABS = ['log', 'day', 'trends', 'weight'] as const
export type Tab = (typeof TABS)[number]

// Hash routing: GitHub Pages has no server rewrites.
const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
const read = (): Tab => TABS.find((t) => window.location.hash === `#/${t}`) ?? 'log'

export const useTab = () => useSyncExternalStore(subscribe, read)
