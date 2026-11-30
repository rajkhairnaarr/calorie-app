import { useState, type ReactNode } from 'react'
import { localDate } from '../lib/dates'
import { energy, goalDate, SPEED_OPTIONS } from '../lib/targets'
import { shortDate } from '../lib/trend'
import type { Goal, Profile } from '../lib/types'

type Inputs = Omit<Profile, 'id'>

/** protein per kg: 1.8 when losing, 1.6 otherwise (SPEC) */
export const proteinFor = (goal: Goal) => (goal === 'lose' ? 1.8 : 1.6)
export const suggestedGoal = (goal: Goal, kg: number) => Math.min(250, Math.max(30, goal === 'maintain' ? kg : kg + (goal === 'lose' ? -5 : 4)))

export const goalProblem = (p: Inputs) =>
  p.goal === 'lose' && p.goal_weight_kg >= p.weight_kg ? 'Pick a goal weight below your current weight.'
  : p.goal === 'gain' && p.goal_weight_kg <= p.weight_kg ? 'Pick a goal weight above your current weight.'
  : ''

export function Radio({ on }: { on: boolean }) {
  return <span aria-hidden className={`h-[22px] w-[22px] shrink-0 rounded-full ${on ? 'bg-lime' : 'border-[1.5px] border-line3'}`} />
}

/** Easy / Steady / Fast, each with the date it lands on and its calories. */
export function PaceList({ p, onPick }: { p: Inputs; onPick: (speed: number) => void }) {
  const today = localDate()
  // an older plan may hold a pace that is no longer offered, so mark the closest
  const chosen = SPEED_OPTIONS.reduce((a, b) => (Math.abs(b - p.speed) < Math.abs(a - p.speed) ? b : a))
  return (
    <div role="group" aria-label="pace" className="flex flex-col border-b border-line1">
      {SPEED_OPTIONS.map((speed, i) => {
        const e = energy({ ...p, speed })
        const date = goalDate(p.weight_kg, p.goal_weight_kg, e.actualRate, today)
        return (
          <button key={speed} type="button" aria-pressed={chosen === speed} onClick={() => onPick(speed)} className="flex min-h-[68px] items-center gap-3.5 border-t border-line1 text-left">
            <Radio on={chosen === speed} />
            <span className="flex flex-1 flex-col gap-1">
              <span className="text-row">{['Easy', 'Steady', 'Fast'][i]}</span>
              <span className="text-caption text-ink2">{speed} kg a week{speed - e.actualRate > 0.05 && p.goal === 'lose' ? ' · capped for safety' : i === 1 && ' · recommended'}</span>
            </span>
            <span className="flex flex-col items-end gap-1">
              <span className="whitespace-nowrap font-serif text-[24px] font-light">{date ? shortDate(date, today) : '—'}</span>
              <span className="label">{e.target.toLocaleString('en-IN')} kcal</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** A labelled row with a large number you can type into. Out-of-range values are clamped on leaving. */
export function NumberRow({ label, unit, value, min, max, onChange }: { label: string; unit: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="flex min-h-[68px] items-center justify-between gap-3 border-t border-line1">
      <span className="text-body text-ink2">{label}</span>
      <span className="flex items-baseline gap-1.5">
        <input
          inputMode="decimal"
          value={draft ?? value}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            const n = Number((draft ?? '').replace(',', '.'))
            if (draft?.trim() && Number.isFinite(n)) onChange(Math.min(max, Math.max(min, Math.round(n * 10) / 10)))
            setDraft(null)
          }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
          className="w-[4ch] bg-transparent text-right font-serif text-[40px] font-light"
        />
        <span className="w-10 text-body text-ink2">{unit}</span>
      </span>
    </label>
  )
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="flex min-h-[68px] items-center justify-between gap-3 border-t border-line1">{children}</div>
}
