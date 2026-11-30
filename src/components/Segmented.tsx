import { useLayoutEffect, useRef, useState } from 'react'
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group'

/** Text options with a lime underline that slides to the chosen one. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: string }) {
  const group = useRef<HTMLDivElement>(null)
  const [line, setLine] = useState<{ x: number; y: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const el = group.current!
    const measure = () => {
      const b = el.querySelector<HTMLElement>('[data-state="on"]')
      // zero while hidden, e.g. inside a dialog that has not opened yet
      setLine(b?.offsetWidth ? { x: b.offsetLeft, y: b.offsetTop + b.offsetHeight - 1.5, w: b.offsetWidth } : null)
    }
    measure()
    // also catches late fonts, wrapping and the dialog opening
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    el.querySelectorAll('button').forEach((b) => watch.observe(b))
    return () => watch.disconnect()
  }, [value])

  return (
    // an empty value means the chosen option was tapped again; one must stay chosen
    <ToggleGroup ref={group} type="single" value={value} onValueChange={(v) => { if (v) onChange(v as T) }} aria-label={label} className="relative flex flex-wrap gap-x-5.5 gap-y-2">
      {options.map((o) => (
        <ToggleGroupItem key={o} value={o}
          className={`hit pb-[7px] text-row capitalize transition-[color,scale] duration-200 ${o === value ? 'text-ink' : 'text-ink3'}`}>
          {o}
        </ToggleGroupItem>
      ))}
      {line && (
        <span aria-hidden className="absolute left-0 top-0 h-[1.5px] w-px origin-left bg-lime transition-transform duration-200 ease-out-strong"
          style={{ transform: `translate(${line.x}px, ${line.y}px) scaleX(${line.w})` }} />
      )}
    </ToggleGroup>
  )
}
