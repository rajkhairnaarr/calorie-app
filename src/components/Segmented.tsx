/** Text options with a lime underline on the chosen one. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-x-5.5 gap-y-2">
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}
          className={`hit border-b-[1.5px] pb-[7px] text-row capitalize ${o === value ? 'border-lime text-ink' : 'border-transparent text-ink3'}`}>
          {o}
        </button>
      ))}
    </div>
  )
}
