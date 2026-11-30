import { useState, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { ArtCard } from '../components/ArtCard'
import { Stepper } from '../components/Stepper'
import { WeekPreview } from '../components/WeekPreview'
import { useData } from '../data/context'
import { localDate } from '../lib/dates'
import { ACTIVITY, computeTargets, DEFAULT_HIGH_DAYS, energy, goalEta, PROTEIN_OPTIONS, SPEED_OPTIONS } from '../lib/targets'
import type { Profile } from '../lib/types'

const STEPS = ['name', 'sex', 'age', 'height', 'weight', 'goal', 'speed', 'activity', 'eating pattern'] as const

const DEFAULTS: Omit<Profile, 'id'> = {
  name: '', sex: 'male', age: 28, height_cm: 170, weight_kg: 70, goal_weight_kg: 65, goal: 'lose', speed: 0.45,
  activity: 1.375, protein_per_kg: 1.6, pattern: 'steady', high_days: DEFAULT_HIGH_DAYS,
}

const fmt = (n: number) => n.toLocaleString('en-IN')
const range = (a: number, b: number) => (a === b ? `${a}` : `${Math.min(a, b)}–${Math.max(a, b)}`)

function Option({ on, title, hint, onClick, children }: { on: boolean; title: string; hint?: string; onClick: () => void; children?: ReactNode }) {
  return (
    <div className={`rounded-option ${on ? 'bg-bg text-ink' : 'bg-white/20'}`}>
      <button type="button" aria-pressed={on} onClick={onClick} className="flex min-h-11 w-full flex-col gap-1.5 px-5 py-4 text-left">
        <span className="flex w-full items-center justify-between text-[17px] font-semibold leading-none">
          {title}
          <span aria-hidden className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${on ? 'bg-ink text-onlight' : ''}`}>{on ? '✓' : ''}</span>
        </span>
        {hint && <span className={`text-small ${on ? 'text-ink2' : 'text-white/90'}`}>{hint}</span>}
      </button>
      {on && children && <div className="px-5 pb-4">{children}</div>}
    </div>
  )
}

function Panel({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-4 rounded-option bg-glassdark px-5 py-4">{children}</div>
}

export function Onboarding({ userId, existing, onDone }: { userId: string; existing?: Profile; onDone?: () => void }) {
  const { data, put } = useData()
  const [step, setStep] = useState(0)
  const [p, setP] = useState<Omit<Profile, 'id'>>(existing ?? DEFAULTS)
  const set = (patch: Partial<typeof p>) => setP((v) => ({ ...v, ...patch }))
  const name = p.name.trim()

  const goalProblem =
    p.goal === 'lose' && p.goal_weight_kg >= p.weight_kg ? 'pick a goal weight below your current weight.'
    : p.goal === 'gain' && p.goal_weight_kg <= p.weight_kg ? 'pick a goal weight above your current weight.'
    : ''
  const t = computeTargets(p)
  const e = energy(p)
  const cycling = p.pattern === 'cycling' && p.high_days.length > 0
  const blocked = (step === 0 && !name) || (step === 5 && !!goalProblem)

  const suggested = (goal: Profile['goal'], kg: number) =>
    Math.min(250, Math.max(30, goal === 'maintain' ? kg : kg + (goal === 'lose' ? -5 : 4)))

  // a chosen goal weight survives re-tapping the same goal, or a weigh-in edit that keeps it valid
  const setGoal = (goal: Profile['goal']) => {
    if (goal !== p.goal) set({ goal, goal_weight_kg: suggested(goal, p.weight_kg) })
  }

  const setWeight = (weight_kg: number) => {
    if (weight_kg === p.weight_kg) return
    const keep = !!existing && (p.goal === 'lose' ? p.goal_weight_kg < weight_kg : p.goal === 'gain' && p.goal_weight_kg > weight_kg)
    set({ weight_kg, goal_weight_kg: keep ? p.goal_weight_kg : suggested(p.goal, weight_kg) })
  }

  const toggleDay = (d: number) => {
    const next = p.high_days.includes(d) ? p.high_days.filter((x) => x !== d) : [...p.high_days, d].sort()
    if (next.length >= 1 && next.length <= 4) set({ high_days: next })
  }

  const save = async () => {
    const today = localDate()
    const profile: Profile = { ...p, name, id: userId, goal_weight_kg: p.goal === 'maintain' ? p.weight_kg : p.goal_weight_kg }
    const sameDay = data.targets.find((r) => r.effective_from === today)
    // both rows land in state at once, so a second tap reuses today's target id
    await Promise.all([
      put('profiles', [profile]),
      put('targets', [{ id: sameDay?.id ?? crypto.randomUUID(), effective_from: today, pattern: p.pattern, high_days: p.high_days, ...computeTargets(profile) }]),
    ])
    if (!data.weight_logs.length) await put('weight_logs', [{ id: crypto.randomUUID(), local_date: today, kg: p.weight_kg }])
    onDone?.()
  }

  const plan = step === STEPS.length
  const question = [
    'what should we call you?', 'what is your sex?', 'how old are you?', 'how tall are you?', 'what do you weigh?',
    'what are you aiming for?', p.goal === 'maintain' ? 'how much protein?' : 'how fast do you want to go?',
    'how active is a normal week?', 'should every day look the same?',
  ][step]

  const eta = goalEta(p.weight_kg, p.goal_weight_kg, e.actualRate, localDate())
  const summary =
    p.goal === 'maintain' ? 'to hold your weight where it is.'
    : eta ? `to ${p.goal} about ${Math.abs(e.actualRate).toFixed(2)} kg a week and reach ${p.goal_weight_kg} kg around ${eta}.`
    : `the safety limits leave no room to ${p.goal} weight on this plan. try a higher activity level.`

  const rows = [
    ['protein', `${t.steady.protein} g`, 'every day'],
    ['carbs', `${range(t.low.carbs, t.high.carbs)} g`, cycling ? 'by day' : 'every day'],
    ['fat', `${range(t.high.fat, t.low.fat)} g`, cycling ? 'by day' : 'every day'],
  ]

  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col">
      <ArtCard slot={1 + (plan ? 0 : 1)} full>
        <form
          className="flex flex-1 flex-col"
          onSubmit={(ev) => {
            ev.preventDefault()
            if (blocked) return
            if (plan) void save()
            else setStep(step + 1)
          }}
        >
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              aria-label="back"
              onClick={() => (step ? setStep(step - 1) : onDone?.())}
              className={`hit flex h-10 w-10 items-center justify-center rounded-full bg-glass ${!step && !existing ? 'invisible' : ''}`}
            >
              <ArrowLeft size={18} aria-hidden />
            </button>
            <div role="progressbar" aria-label="setup progress" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={Math.min(step + 1, STEPS.length)} className="flex flex-1 gap-1">
              {STEPS.map((s, i) => <span key={s} className={`h-[3px] flex-1 rounded-sm ${i <= step ? 'bg-white' : 'bg-white/35'}`} />)}
            </div>
          </div>

          <p className="mt-8.5 text-eyebrow text-white/90">
            {plan ? `your plan, ${name.toLowerCase()}` : `${step === STEPS.length - 1 ? 'almost done · ' : ''}${STEPS[step]}`}
          </p>
          <h1 className="mt-2 text-headline">{plan ? `about ${fmt(t.steady.kcal)} kcal a day` : question}</h1>
          {plan && <p className="mt-2.5 text-body text-white/90">{summary}</p>}
          <div className="min-h-5 flex-1" />

          <div className="flex flex-col gap-2">
            {step === 0 && (
              <input
                autoFocus aria-label="your name" placeholder="your name" maxLength={40} value={p.name}
                onChange={(ev) => set({ name: ev.target.value })}
                className="h-14 rounded-full bg-glassdark px-5 text-[17px] text-white placeholder:text-ink2"
              />
            )}
            {step === 1 && (['male', 'female'] as const).map((s) => (
              <Option key={s} on={p.sex === s} title={s} onClick={() => set({ sex: s })} />
            ))}
            {step === 1 && <p className="px-1 text-caption text-white/90">used only for the calorie formula.</p>}
            {step === 2 && <Panel><Stepper label="age" unit="yrs" value={p.age} step={1} min={18} max={100} onChange={(age) => set({ age })} /></Panel>}
            {step === 3 && <Panel><Stepper label="height" unit="cm" value={p.height_cm} step={1} min={120} max={230} onChange={(height_cm) => set({ height_cm })} /></Panel>}
            {step === 4 && <Panel><Stepper label="weight" unit="kg" value={p.weight_kg} step={0.5} min={30} max={250} onChange={setWeight} /></Panel>}
            {step === 5 && (
              <>
                {(['lose', 'maintain', 'gain'] as const).map((g) => (
                  <Option key={g} on={p.goal === g} title={g === 'maintain' ? 'stay where i am' : `${g} weight`} onClick={() => setGoal(g)} />
                ))}
                {p.goal !== 'maintain' && (
                  <Panel>
                    <span className="text-caption text-ink2">goal weight</span>
                    <Stepper label="goal weight" unit="kg" value={p.goal_weight_kg} step={0.5} min={30} max={250} onChange={(goal_weight_kg) => set({ goal_weight_kg })} />
                    {goalProblem && <p role="alert" className="text-small">{goalProblem}</p>}
                  </Panel>
                )}
              </>
            )}
            {step === 6 && (
              <>
                {p.goal !== 'maintain' && SPEED_OPTIONS.map((s, i) => (
                  <Option key={s} on={p.speed === s} title={`${s} kg a week`} hint={['gentle', 'steady', 'fast'][i]} onClick={() => set({ speed: s })} />
                ))}
                <Panel>
                  <span id="protein-label" className="text-caption text-ink2">protein, grams per kg of body weight</span>
                  <div role="group" aria-labelledby="protein-label" className="grid grid-cols-4 gap-2">
                    {PROTEIN_OPTIONS.map((v) => (
                      <button key={v} type="button" aria-pressed={p.protein_per_kg === v} onClick={() => set({ protein_per_kg: v })}
                        className={`min-h-11 rounded-full text-caption ${p.protein_per_kg === v ? 'bg-ink !font-semibold text-onlight' : 'border border-line3'}`}>
                        {v.toFixed(1)}
                      </button>
                    ))}
                  </div>
                </Panel>
              </>
            )}
            {step === 7 && ACTIVITY.map((a) => (
              <Option key={a.factor} on={p.activity === a.factor} title={a.label} onClick={() => set({ activity: a.factor })} />
            ))}
            {step === 8 && (
              <>
                <Option on={p.pattern === 'steady'} title="steady" hint={`same targets every day: ${fmt(t.steady.kcal)} kcal, ${t.steady.carbs} g carbs`} onClick={() => set({ pattern: 'steady' })} />
                <Option on={p.pattern === 'cycling'} title="carb cycling" hint="more carbs on training days, fewer on rest days. protein stays the same." onClick={() => set({ pattern: 'cycling' })}>
                  <div className="flex flex-col gap-2.5">
                    <WeekPreview highDays={p.high_days} height={48} onToggle={toggleDay} />
                    <div className="flex justify-between gap-2 text-micro leading-snug text-ink2">
                      <span>high · {fmt(t.high.kcal)} kcal · {t.high.carbs} g carbs</span>
                      <span>low · {fmt(t.low.kcal)} · {t.low.carbs} g</span>
                    </div>
                    <span className="text-caption !font-semibold">you still average {fmt(t.steady.kcal)} kcal a day</span>
                  </div>
                </Option>
              </>
            )}
            {plan && (
              <div className="flex flex-col rounded-option bg-glassdark px-4.5 py-1.5">
                {rows.map(([label, value, when]) => (
                  <div key={label} className="flex items-baseline justify-between border-b border-white/10 py-3">
                    <span className="text-[15px] font-medium">{label}</span>
                    <span className="text-item">{value} <span className="text-[13px] font-normal text-ink2">{when}</span></span>
                  </div>
                ))}
                {cycling && <div className="pb-3 pt-3.5"><WeekPreview highDays={p.high_days} /></div>}
                <p className="py-3 text-micro leading-snug text-ink2">
                  you burn about {fmt(Math.round(e.tdee))} kcal a day (Mifflin–St Jeor × your activity level).
                </p>
              </div>
            )}
          </div>

          <button type="submit" disabled={blocked} className={`mt-4 h-[58px] ${plan ? 'btn-primary' : 'btn-primary !bg-onlight !text-ink'}`}>
            {plan ? (existing ? 'save plan' : 'start logging') : 'continue'}
          </button>
          <p className="mt-3 min-h-4 text-center text-caption text-white/90">
            {plan ? 'you can change any of this later' : step === 8 ? 'not sure? start steady and switch any time' : ''}
          </p>
        </form>
      </ArtCard>
    </main>
  )
}
