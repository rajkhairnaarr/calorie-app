import { useState } from 'react'
import { useData } from '../data/context'
import { localDate } from '../lib/dates'
import { ACTIVITY, computeTargets, energy, goalDate } from '../lib/targets'
import { shortDate } from '../lib/trend'
import type { Profile } from '../lib/types'
import { useSavePlan } from '../lib/useSavePlan'
import { goalProblem, NumberRow, PaceList, proteinFor, suggestedGoal } from './PlanFields'
import { Segmented } from './Segmented'
import { Sheet } from './Sheet'
import { WeekPreview } from './WeekPreview'
import { Button } from '@/components/ui/button'
import { SheetClose } from '@/components/ui/sheet'

const GOALS = ['lose', 'maintain', 'gain'] as const

export function AdjustSheet({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const { data, put } = useData()
  const save = useSavePlan()
  const [p, setP] = useState(profile)
  const set = (patch: Partial<Profile>) => setP((v) => ({ ...v, ...patch }))
  const today = localDate()
  const problem = goalProblem(p)
  const kcal = computeTargets(p).steady.kcal
  const reach = goalDate(p.weight_kg, p.goal_weight_kg, energy(p).actualRate, today)

  const toggleDay = (d: number) => {
    const next = p.high_days.includes(d) ? p.high_days.filter((x) => x !== d) : [...p.high_days, d].sort()
    if (next.length >= 1 && next.length <= 4) set({ high_days: next })
  }

  return (
    <Sheet label="adjust plan" onClose={onClose}>
      <div className="flex items-center justify-between">
        <h2 className="label">Adjust plan</h2>
        <SheetClose asChild><button type="button" className="hit text-body text-ink2">Cancel</button></SheetClose>
      </div>
      <div className="flex flex-col gap-2">
        <p className="flex items-baseline gap-2">
          <span className="font-dot text-display font-extrabold">{kcal.toLocaleString('en-IN')}</span>
          <span className="text-body text-ink2">kcal a day</span>
        </p>
        <p className="text-body text-ink2">
          {p.goal === 'maintain' ? 'Holding your weight where it is.' : reach ? `${p.goal_weight_kg} kg by ${shortDate(reach, today)}.` : 'No goal date with these numbers.'}
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        <span className="label">Goal</span>
        <Segmented label="goal" options={GOALS} value={p.goal}
          onChange={(goal) => { if (goal !== p.goal) set({ goal, goal_weight_kg: suggestedGoal(goal, p.weight_kg), protein_per_kg: proteinFor(goal) }) }} />
      </div>
      <label className="flex min-h-11 items-center justify-between gap-3">
        <span className="label">Activity</span>
        <select value={p.activity} onChange={(e) => set({ activity: Number(e.target.value) })} className="min-h-11 bg-transparent text-right text-row">
          {ACTIVITY.map((a) => <option key={a.factor} value={a.factor} className="bg-sheet">{a.label}</option>)}
        </select>
      </label>
      <div className="flex flex-col gap-2.5">
        <span className="label">Sex, for the calorie formula</span>
        <Segmented label="sex" options={['female', 'male'] as const} value={p.sex} onChange={(sex) => set({ sex })} />
      </div>
      <div className="border-b border-line1">
        <label className="flex min-h-19 items-center justify-between gap-3 border-t border-line1">
          <span className="text-body text-ink2">Name</span>
          <input maxLength={40} value={p.name} onChange={(e) => set({ name: e.target.value })} className="min-h-11 min-w-0 flex-1 bg-transparent text-right text-row" />
        </label>
        <NumberRow label="Age" unit="years" value={p.age} min={18} max={100} onChange={(age) => set({ age: Math.round(age) })} />
        <NumberRow label="Height" unit="cm" value={p.height_cm} min={120} max={230} onChange={(height_cm) => set({ height_cm })} />
        <NumberRow label="Weight now" unit="kg" value={p.weight_kg} min={30} max={250} onChange={(weight_kg) => set({ weight_kg })} />
        {p.goal !== 'maintain' && <NumberRow label="Goal weight" unit="kg" value={p.goal_weight_kg} min={30} max={250} onChange={(goal_weight_kg) => set({ goal_weight_kg })} />}
      </div>
      {problem && <p role="alert" className="text-small text-ink">{problem}</p>}
      {p.goal !== 'maintain' && (
        <div>
          <span className="label">Pace</span>
          <PaceList p={p} onPick={(speed) => set({ speed })} />
        </div>
      )}
      <div className="flex flex-col gap-3">
        <span className="label">Eating pattern</span>
        <Segmented label="eating pattern" options={['steady', 'cycling'] as const} value={p.pattern} onChange={(pattern) => set({ pattern })} />
        {p.pattern === 'cycling' && (
          <>
            <p className="text-small text-ink2">Tap your high-carb days. Your weekly average stays the same.</p>
            <WeekPreview highDays={p.high_days} height={48} onToggle={toggleDay} />
          </>
        )}
      </div>
      <Button type="button" disabled={!!problem || !p.name.trim()}
        onClick={async () => {
          await save(p)
          // a changed weight counts as today's weigh-in
          if (p.weight_kg !== profile.weight_kg) {
            const date = localDate()
            const existing = data.weight_logs.filter((l) => l.local_date === date).at(-1)
            await put('weight_logs', [{ id: existing?.id ?? crypto.randomUUID(), local_date: date, kg: p.weight_kg }])
          }
          onClose()
        }}>
        Save plan
      </Button>
    </Sheet>
  )
}
