export function Segmented<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-full bg-surface p-[3px]">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}
          className={`hit min-w-11 rounded-full px-2.5 py-[7px] text-micro ${o === value ? 'bg-active !font-semibold' : 'text-ink3'}`}>
          {o}
        </button>
      ))}
    </div>
  )
}
