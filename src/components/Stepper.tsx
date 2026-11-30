import { Button } from '@/components/ui/button'
type Props = { label: string; unit: string; value: number; step: number; min: number; max: number; onChange: (v: number) => void }

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100))

/** Big − value + control. The value can also be typed. */
export function Stepper({ label, unit, value, step, min, max, onChange }: Props) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Button type="button" variant="ring" size="step" aria-label={`less ${label}`} onClick={() => onChange(clamp(value - step, min, max))}>−</Button>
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
          className="w-[3.4ch] min-w-0 bg-transparent text-center font-dot text-stepper font-extrabold"
        />
        <span className="text-body text-ink2">{unit}</span>
      </label>
      <Button type="button" variant="ring" size="step" aria-label={`more ${label}`} onClick={() => onChange(clamp(value + step, min, max))}>+</Button>
    </div>
  )
}
