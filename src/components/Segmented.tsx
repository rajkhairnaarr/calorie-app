import { useLayoutEffect, useRef, useState } from 'react'

/** Text options with a lime underline that slides to the chosen one. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: string }) {
  const group = useRef<HTMLDivElement>(null)
  const [line, setLine] = useState<{ x: number; y: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const el = group.current!
    const measure = () => {
      const b = el.querySelector<HTMLElement>('[aria-pressed="true"]')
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
    <div ref={group} role="group" aria-label={label} className="relative flex flex-wrap gap-x-5.5 gap-y-2">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}
          className={`hit pb-[7px] text-row capitalize transition-[color,scale] duration-200 ${o === value ? 'text-ink' : 'text-ink3'}`}>
          {o}
        </button>
      ))}
      {line && (
        <span aria-hidden className="absolute left-0 top-0 h-[1.5px] w-px origin-left bg-lime transition-transform duration-200 ease-out-strong"
          style={{ transform: `translate(${line.x}px, ${line.y}px) scaleX(${line.w})` }} />
      )}
    </div>
  )
}
