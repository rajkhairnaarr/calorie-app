import { ArrowUp, ArrowUpRight, Check, ChevronLeft } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { goalProblem, NumberRow, PaceList, proteinFor, Row, suggestedGoal } from '../components/PlanFields'
import { Stepper } from '../components/Stepper'
import { localDate } from '../lib/dates'
import { ACTIVITY, computeTargets, DEFAULT_HIGH_DAYS, energy, goalDate } from '../lib/targets'
import { shortDate } from '../lib/trend'
import type { Goal, Profile } from '../lib/types'
import { useSavePlan } from '../lib/useSavePlan'

type Draft = Omit<Profile, 'id'>

const DEFAULTS: Draft = {
  name: '', sex: 'female', age: 28, height_cm: 165, weight_kg: 70, goal_weight_kg: 65, goal: 'lose', speed: 0.5,
  activity: 1.375, protein_per_kg: 1.8, pattern: 'steady', high_days: DEFAULT_HIGH_DAYS,
}

// the sample rows are what the parser and food list really give for this text
const HOOK = [['2 eggs, 2 slices brown bread', '289'], ['1 katori dal, 2 roti', '331'], ['half a paratha', '89'], ['1 bowl poha', '325']]
const DEMO = [['Rice', '1 bowl · 250 g', '“a bowl” → 1 bowl', '293'], ['Beer', '1 serving · 330 g', '“a beer” → 330 g', '142']]
const TRY = ['coffee with a splash of milk', '2 slices of pizza', '1 bowl poha', '2 idli, sambar']
const WEEKS = [71.8, 71.6, 71.7, 71.9, 71.4, 71.5, 71.6, 71.2, 71.5, 71, 71.3, 71.1, 70.8, 71.2, 71, 70.7, 70.9, 70.5, 70.8, 70.6, 71.4, 70.9, 70.7, 70.6, 70.8, 70.4, 70, 70.5, 70.3]

const fmt = (n: number) => n.toLocaleString('en-IN')

function TrendArt() {
  const x = (i: number) => 6 + i * (330 / 28)
  const y = (v: number) => 30 + ((72.2 - v) / 2.4) * 160
  const line = WEEKS.reduce<number[]>((t, v) => [...t, (t.at(-1) ?? v) + 0.15 * (v - (t.at(-1) ?? v))], [])
  return (
    <figure className="m-0">
      <svg viewBox="0 0 342 200" className="block w-full overflow-visible" role="img" aria-label="four weeks of weigh-ins with one jump of 0.8 kg after a wedding, while the trend line barely moves">
        <path d="M0 30H342M0 110H342M0 190H342" className="stroke-line1" fill="none" />
        {WEEKS.map((v, i) => i !== 20 && <circle key={i} cx={x(i)} cy={y(v)} r="2" className="fill-dots" />)}
        <path d={line.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join('')} fill="none" className="stroke-lime" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx={x(20)} cy={y(WEEKS[20])} r="4.5" className="fill-amber" />
        <path d={`M${x(20)} ${y(WEEKS[20]) - 6}V40`} className="stroke-amber" />
        <text x={x(20) - 4} y="14" className="fill-amber font-mono text-[12px]">SAT · WEDDING</text>
        <text x={x(20) - 4} y="32" className="fill-ink text-[13px]">Scale +0.8 kg</text>
      </svg>
      <figcaption className="label flex justify-between pt-2.5"><span>4 weeks</span><span>Trend barely moved</span></figcaption>
    </figure>
  )
}

function PlanArt({ from, to, label }: { from: number; to: number; label: string }) {
  const y = (v: number) => 14 + ((Math.max(from, to) + 0.6 - v) / (Math.abs(from - to) + 1.2)) * 130
  const line = Array.from({ length: 31 }, (_, i) => `${6 + (i / 30) * 330} ${y(from + (to - from) * (1 - (1 - i / 30) ** 1.25))}`).join('L')
  return (
    <figure className="m-0">
      <svg viewBox="0 0 342 150" className="block w-full overflow-visible" role="img" aria-label={`weight from ${from} to ${to} kg`}>
        <path d={`M${line}L336 150L6 150Z`} className="fill-lime/10" />
        <path d={`M${line}`} className="stroke-lime" strokeWidth="2" fill="none" />
        <circle cx="6" cy={y(from)} r="5" className="fill-ink" />
        <circle cx="336" cy={y(to)} r="6" className="fill-lime" />
        <circle cx="336" cy={y(to)} r="12" fill="none" className="stroke-lime/40" />
      </svg>
      <figcaption className="label flex justify-between pt-2.5"><span className="text-ink">Today {from}</span><span>{label}</span><span className="text-lime">{to} kg</span></figcaption>
    </figure>
  )
}

export function Onboarding({ userId, onDone }: { userId: string; onDone: (firstText: string) => void }) {
  const save = useSavePlan()
  const [step, setStep] = useState(1)
  const [p, setP] = useState(DEFAULTS)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (patch: Partial<Draft>) => setP((v) => ({ ...v, ...patch }))
  const problem = goalProblem(p)
  const t = computeTargets(p)
  const e = energy(p)
  const today = localDate()
  const reach = goalDate(p.weight_kg, p.goal_weight_kg, e.actualRate, today)

  const setGoal = (goal: Goal) => {
    if (goal !== p.goal) set({ goal, goal_weight_kg: suggestedGoal(goal, p.weight_kg), protein_per_kg: proteinFor(goal) })
  }
  const setWeight = (weight_kg: number) => {
    if (weight_kg !== p.weight_kg) set({ weight_kg, goal_weight_kg: suggestedGoal(p.goal, weight_kg) })
  }
  const finish = async (firstText: string) => {
    if (saving) return
    setSaving(true)
    await save({ ...p, id: userId })
    onDone(firstText)
  }

  const next = () => setStep((s) => s + 1)
  const button = (label: string, disabled = false) => <button type="submit" disabled={disabled} className="btn-primary">{label}</button>

  let body: ReactNode
  let foot: ReactNode
  if (step === 1) {
    body = (
      <>
        <h1 className="h-page !text-[54px] !leading-[0.98]">Calorie counting, minus the counting.</h1>
        <div>
          <p className="label pb-3">You type · dusk counts</p>
          {HOOK.map(([line, kcal], i) => (
            <p key={line} className={`flex min-h-[52px] items-center gap-3 border-t border-line1 text-[18px] ${i === 3 ? 'text-lime' : ''}`}>
              <span className="flex-1">{line}</span><span className="font-mono text-body">{kcal}</span>
            </p>
          ))}
        </div>
      </>
    )
    foot = <><p className="pb-3 text-body text-ink2">No barcodes. No database to search. No kitchen scale.</p>{button('Show me how')}</>
  } else if (step === 2) {
    body = (
      <>
        <p className="font-serif text-[34px] font-light italic leading-tight">“a bowl of rice and a beer”</p>
        <p className="label !text-lime">Dusk heard</p>
        <ul>
          {DEMO.map(([name, portion, why, kcal]) => (
            <li key={name} className="flex items-start gap-3 border-t border-line1 py-4">
              <span className="flex flex-1 flex-col gap-2">
                <span className="text-[19px]">{name}</span>
                <span className="text-small">{portion}</span>
                <span className="font-mono text-micro text-ink3">{why}</span>
              </span>
              <span className="font-mono text-row">{kcal}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-col gap-3">
          <h2 className="font-serif text-[38px] font-light leading-none">Write it the way you’d text a friend.</h2>
          <p className="text-body text-ink2">Grams, cups, slices, katoris. dusk picks the portion, and you can change it with one tap.</p>
        </div>
      </>
    )
    foot = button('Next')
  } else if (step === 3) {
    body = (
      <>
        <h1 className="h-page">One big dinner won’t undo your week.</h1>
        <TrendArt />
        <p className="text-item leading-normal text-ink2">Your weight swings up to a kilo a day from water and salt. dusk follows the line underneath, so a heavy day reads as what it is: one day. Going over shows in amber, never red.</p>
      </>
    )
    foot = button('Build my plan')
  } else if (step === 4) {
    body = (
      <>
        <h1 className="h-page">What do you want from this?</h1>
        <div role="group" aria-label="goal" className="border-b border-line1">
          {([['lose', 'Lose weight', 'Steady, no crash diets'], ['maintain', 'Hold steady', 'Eat well and stay where you are'], ['gain', 'Gain weight', 'Build up with a small surplus']] as const).map(([goal, title, hint]) => (
            <button key={goal} type="button" aria-pressed={p.goal === goal} onClick={() => setGoal(goal)} className="flex min-h-[84px] w-full items-center gap-4 border-t border-line1 text-left">
              <span className="flex flex-1 flex-col gap-1.5">
                <span className={`text-[22px] ${p.goal === goal ? 'text-lime' : ''}`}>{title}</span>
                <span className="text-body text-ink2">{hint}</span>
              </span>
              <span aria-hidden className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-onlight ${p.goal === goal ? 'bg-lime' : 'border-[1.5px] border-line3'}`}>
                {p.goal === goal && <Check size={14} strokeWidth={2.5} />}
              </span>
            </button>
          ))}
        </div>
      </>
    )
    foot = button('Continue')
  } else if (step === 5) {
    body = (
      <>
        <h1 className="h-page">A few numbers about you.</h1>
        <div role="group" aria-label="sex, used only for the calorie formula" className="flex gap-6">
          {(['female', 'male'] as const).map((s) => (
            <button key={s} type="button" aria-pressed={p.sex === s} onClick={() => set({ sex: s })} className={`hit border-b-[1.5px] pb-2 text-row capitalize ${p.sex === s ? 'border-lime' : 'border-transparent text-ink3'}`}>{s}</button>
          ))}
        </div>
        <div className="border-b border-line1">
          <Row>
            <label htmlFor="name" className="text-body text-ink2">Name</label>
            <input id="name" maxLength={40} placeholder="your name" value={p.name} onChange={(ev) => set({ name: ev.target.value })}
              className="min-h-11 min-w-0 flex-1 bg-transparent text-right font-serif text-[30px] font-light placeholder:text-ink3" />
          </Row>
          <NumberRow label="Age" unit="years" value={p.age} min={18} max={100} onChange={(age) => set({ age: Math.round(age) })} />
          <NumberRow label="Height" unit="cm" value={p.height_cm} min={120} max={230} onChange={(height_cm) => set({ height_cm })} />
          <NumberRow label="Weight" unit="kg" value={p.weight_kg} min={30} max={250} onChange={setWeight} />
          <Row>
            <label htmlFor="activity" className="text-body text-ink2">Activity</label>
            <select id="activity" value={p.activity} onChange={(ev) => set({ activity: Number(ev.target.value) })} className="min-h-11 bg-transparent text-right text-row">
              {ACTIVITY.map((a) => <option key={a.factor} value={a.factor} className="bg-sheet">{a.label}</option>)}
            </select>
          </Row>
        </div>
        <p className="text-small text-ink3">Only used to estimate how much energy you burn.</p>
      </>
    )
    foot = button('Continue', !p.name.trim())
  } else if (step === 6) {
    const m2 = (p.height_cm / 100) ** 2
    body = (
      <>
        <h1 className="h-page !text-[40px]">{p.goal === 'maintain' ? 'Holding where you are.' : 'Where to, and how fast?'}</h1>
        {p.goal === 'maintain' ? (
          <p className="text-item text-ink2">About {fmt(t.steady.kcal)} kcal a day keeps you at {p.weight_kg} kg.</p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <p className="label text-center">Goal weight</p>
              <Stepper label="goal weight" unit="kg" value={p.goal_weight_kg} step={0.5} min={30} max={250} onChange={(goal_weight_kg) => set({ goal_weight_kg })} />
              <p role={problem ? 'alert' : undefined} className={`text-center text-caption ${problem ? 'text-amber' : 'text-ink3'}`}>
                {problem || `${Math.abs(p.weight_kg - p.goal_weight_kg).toFixed(1)} kg to go · healthy range at ${p.height_cm} cm is ${Math.round(18.5 * m2)}–${Math.round(24.9 * m2)} kg`}
              </p>
            </div>
            <PaceList p={p} onPick={(speed) => set({ speed })} />
          </>
        )}
      </>
    )
    foot = button('Show my plan', !!problem)
  } else if (step === 7) {
    const weeks = reach ? Math.round((p.weight_kg - p.goal_weight_kg) / e.actualRate) : null
    body = (
      <>
        <p className="label !text-lime">Your plan is ready</p>
        {reach ? (
          <>
            <h1 className="flex flex-col gap-3">
              <span className="font-serif text-title">You reach {p.goal_weight_kg} kg by</span>
              <span className="whitespace-nowrap font-serif text-[96px] font-light leading-[0.9] tracking-[-0.05em] text-lime">{shortDate(reach, today)}</span>
            </h1>
            <PlanArt from={p.weight_kg} to={p.goal_weight_kg} label={`${weeks} weeks`} />
          </>
        ) : (
          <h1 className="h-page">
            {p.goal === 'maintain' ? `You hold steady at ${p.weight_kg} kg.` : `The safety limits leave no room to ${p.goal} weight. Try a higher activity level.`}
          </h1>
        )}
        <dl className="mt-auto grid grid-cols-3 border-t border-line1">
          {[[fmt(t.steady.kcal), 'kcal a day'], [`${t.steady.protein} g`, 'protein a day'], ['0', 'foods off-limits']].map(([v, l]) => (
            <div key={l} className="flex flex-col-reverse justify-end gap-1.5 pr-3 pt-4">
              <dt className="text-caption text-ink2">{l}</dt>
              <dd className="font-serif text-[30px] font-light leading-none">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-caption text-ink3">You burn about {fmt(Math.round(e.tdee))} kcal a day (Mifflin–St Jeor × your activity level).</p>
      </>
    )
    foot = button('Log my first meal')
  } else {
    body = (
      <>
        <p className="label">Last step</p>
        <h1 className="h-page">What did you eat last?</h1>
        <p className="text-item leading-normal text-ink2">Type it any way you like. You’ll see the calories before anything is saved.</p>
        <div className="pt-4">
          <p className="label pb-2.5">Or try one</p>
          {TRY.map((s) => (
            <button key={s} type="button" onClick={() => setText(s)} className="flex min-h-[52px] w-full items-center gap-3 border-t border-line1 text-left">
              <span className="flex-1 font-serif text-[21px] font-light italic">{s}</span>
              <ArrowUpRight size={16} className="text-ink3" aria-hidden />
            </button>
          ))}
        </div>
      </>
    )
    foot = (
      <>
        <div className="flex h-[60px] items-center gap-2 rounded-full bg-surface pl-[22px] pr-1.5 shadow-[inset_0_0_0_1px_oklch(0.88_0.19_125_/_.7)]">
          <input aria-label="what did you eat" maxLength={300} enterKeyHint="send" placeholder="e.g. two eggs and toast" value={text} onChange={(ev) => setText(ev.target.value)}
            className="h-full min-w-0 flex-1 bg-transparent text-row placeholder:text-ink3 focus:outline-none" />
          <button type="submit" aria-label="see calories" disabled={!text.trim() || saving} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-lime text-onlight disabled:opacity-50">
            <ArrowUp size={20} strokeWidth={1.75} aria-hidden />
          </button>
        </div>
        <button type="button" disabled={saving} onClick={() => void finish('')} className="min-h-11 text-body text-ink2">I’ll start at my next meal</button>
      </>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <form className="flex flex-1 flex-col" onSubmit={(ev) => { ev.preventDefault(); if (step === 8) { if (text.trim()) void finish(text.trim()) } else next() }}>
        <div className="flex h-14 shrink-0 items-center justify-between px-6">
          {step === 1 && <span className="font-serif text-[26px] italic">dusk</span>}
          {(step === 2 || step === 3) && (
            <>
              <span aria-hidden className="flex gap-1.5">{[2, 3, 4].map((s) => <span key={s} className={`h-[3px] w-6 rounded-sm ${s <= step ? 'bg-lime' : 'bg-line2'}`} />)}</span>
              <button type="button" onClick={() => setStep(4)} className="min-h-11 text-body text-ink2">Skip</button>
            </>
          )}
          {step >= 4 && step <= 6 && (
            <span className="-ml-3 flex items-center gap-2">
              <button type="button" aria-label="back" onClick={() => setStep(step - 1)} className="flex h-11 w-11 items-center justify-center"><ChevronLeft size={20} aria-hidden /></button>
              <span className="label">Your plan · {step - 3} of 3</span>
            </span>
          )}
          {step === 7 && <button type="button" aria-label="back" onClick={() => setStep(6)} className="-ml-3 flex h-11 w-11 items-center justify-center"><ChevronLeft size={20} aria-hidden /></button>}
        </div>
        <div key={step} className="flex flex-1 animate-rise flex-col gap-8 px-6 pt-6">{body}</div>
        <div className="flex shrink-0 flex-col gap-1 px-6 pb-8 pt-5">{foot}</div>
      </form>
    </main>
  )
}
