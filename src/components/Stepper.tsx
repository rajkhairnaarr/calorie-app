type Props = { label: string; unit: string; value: number; step: number; min: number; max: number; onChange: (v: number) => void }

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100))

/** Big − value + control. The value can also be typed. */
export function Stepper({ label, unit, value, step, min, max, onChange }: Props) {
  const btn = 'flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/10 text-[26px] font-medium'
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" aria-label={`less ${label}`} className={btn} onClick={() => onChange(clamp(value - step, min, max))}>−</button>
      <label className="flex items-baseline justify-center gap-1.5">
        <input
          key={value}
          aria-label={label}
          inputMode="decimal"
          defaultValue={value}
          onBlur={(e) => {
            const n = Number(e.target.value.replace(',', '.'))
            if (e.target.value.trim() && Number.isFinite(n)) onChange(clamp(n, min, max))
            e.target.value = String(value)
          }}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className="w-[3.4ch] min-w-0 bg-transparent text-center text-stepper"
        />
        <span className="text-[20px] font-medium text-white/70">{unit}</span>
      </label>
      <button type="button" aria-label={`more ${label}`} className={btn} onClick={() => onChange(clamp(value + step, min, max))}>+</button>
    </div>
  )
}
