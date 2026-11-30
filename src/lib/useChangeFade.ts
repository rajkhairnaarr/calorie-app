import { useEffect, useRef } from 'react'

/** A short blur-fade when `value` changes, so a new total is noticed. Not on first show. */
export function useChangeFade<E extends HTMLElement>(value: unknown) {
  const ref = useRef<E>(null)
  const last = useRef(value)
  useEffect(() => {
    if (Object.is(last.current, value)) return
    last.current = value
    ref.current?.animate?.([{ opacity: 0.25, filter: 'blur(3px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 200, easing: 'ease-out' })
  }, [value])
  return ref
}
