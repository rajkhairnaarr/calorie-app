import { Braces, Check, ChevronLeft, ChevronRight, FileSpreadsheet, LogOut, Plus, Scale, Settings, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { AdjustSheet } from '../components/AdjustSheet'
import { clock } from '../components/clock'
import { showToast } from '../components/Toast'
import { useData } from '../data/context'
import { parseDate } from '../lib/dates'
import { download, mealsCsv, weightsCsv } from '../lib/export'
import { amountLabel, mealFor, recentFor } from '../lib/logging'
import { journey, milestones, rhythm } from '../lib/story'
import { energy, planFor } from '../lib/targets'
import { dailyTrend, forecast, shortDate, weeklyRate } from '../lib/trend'
import { useLogger } from '../lib/useLogger'
import { useToday } from '../lib/useToday'
import { Button } from '@/components/ui/button'

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN')
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const atHour = (hour: number) => clock(new Date(2000, 0, 1, Math.floor(hour), Math.round((hour % 1) * 60)))

function SettingsView({ signOut, onBack, onAdjust }: { signOut: (() => void) | null; onBack: () => void; onAdjust: () => void }) {
  const { data } = useData()
  const groups = [
    ['Plan', [['Adjust plan', onAdjust, SlidersHorizontal]]],
    ['Export data', [
      ['Meals (CSV)', () => download('dusk-meals.csv', mealsCsv(data), 'text/csv'), FileSpreadsheet],
      ['Weigh-ins (CSV)', () => download('dusk-weights.csv', weightsCsv(data), 'text/csv'), Scale],
      ['Everything (JSON)', () => download('dusk-data.json', JSON.stringify(data, null, 2), 'application/json'), Braces],
    ]],
    ...(signOut ? [['Account', [['Sign out', signOut, LogOut]]]] : []),
  ] as [string, [string, () => void, LucideIcon][]][]

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6">
      <button type="button" onClick={onBack} className="ml-3 mt-3 flex h-11 items-center gap-0.5 text-row"><ChevronLeft size={22} strokeWidth={1.5} aria-hidden />You</button>
      <div className="flex flex-col gap-7 px-6 pt-4">
        <div className="relative isolate -mx-6 px-6 pb-2" style={{ '--heat': 0.15 } as CSSProperties}><div aria-hidden className="dot-field -top-16" /><h1 className="h-page">Settings</h1></div>
        {groups.map(([title, rows]) => (
          <section key={title}>
            <h2 className="label pb-1.5">{title}</h2>
            {rows.map(([label, onClick, Icon]) => (
              <button key={label} type="button" onClick={onClick} className="flex min-h-13 w-full items-center gap-3 border-t border-line1 text-left text-row">
                <Icon size={18} className="text-ink2" aria-hidden /><span className="flex-1">{label}</span><ChevronRight size={14} className="text-ink3" aria-hidden />
              </button>
            ))}
          </section>
        ))}
        {!signOut && <p className="text-small text-ink3">Your log is saved in this browser only. Clearing site data deletes it.</p>}
        <p className="flex flex-col items-center gap-1 pt-6 text-small text-ink3"><span className="font-dot text-[40px] font-extrabold leading-none text-ink2">dusk</span>thanks for eating with us</p>
      </div>
    </div>
  )
}

export function You({ signOut }: { signOut: (() => void) | null }) {
  const { data } = useData()
  const log = useLogger()
  const today = useToday()
  const [settings, setSettings] = useState(false)
  const [adjust, setAdjust] = useState(false)
  // the regular just logged shows a tick for a moment
  const [logged, setLogged] = useState<string | null>(null)
  const profile = data.profiles[0]
  const plan = planFor(data.targets, today)
  const series = dailyTrend(data.weight_logs, today)
  const trip = journey(series, profile.goal, profile.goal_weight_kg)
  const cast = series.length
    ? forecast({ trend: series[series.length - 1].trend, rate: weeklyRate(series), goalWeight: profile.goal_weight_kg, goal: profile.goal, weighIns: series.filter((d) => d.scale !== null).length, today })
    : null
  const rate = Math.abs(energy(profile).actualRate)
  const regulars = recentFor(null, today, data.log_entries, data.log_items, 5, 28)
  const beat = rhythm(data.log_entries, today)
  const marks = milestones(series, data.log_entries, profile.goal, profile.goal_weight_kg)
  const first = [...data.log_entries.map((e) => e.local_date), ...data.weight_logs.map((l) => l.local_date)].sort()[0] ?? today
  const day = Math.round((parseDate(today).getTime() - parseDate(first).getTime()) / 86_400_000) + 1
  const at = trip ? `${trip.frac * 100}%` : '0%'

  const sheet = adjust && <AdjustSheet profile={profile} onClose={() => setAdjust(false)} />
  if (settings) return <><SettingsView signOut={signOut} onBack={() => setSettings(false)} onAdjust={() => setAdjust(true)} />{sheet}</>

  return (
    <>
      <div className="relative z-10 flex shrink-0 items-center justify-between pl-6 pr-3 pt-2">
        <span className="label">Day {day} · since {shortDate(first, today)}</span>
        <button type="button" aria-label="settings" onClick={() => setSettings(true)} className="flex h-11 w-11 items-center justify-center"><Settings size={22} strokeWidth={1.5} aria-hidden /></button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto overscroll-contain px-6 pb-6 pt-2">
        <section aria-label="you" className="relative isolate -mx-6 px-6 pb-2 pt-4" style={{ '--heat': 0.2 } as CSSProperties}>
          <div aria-hidden className="dot-field" />
          <h1 className="break-words text-[56px] font-light leading-[0.95] tracking-[-0.035em]">{profile.name}</h1>
          <p className="pt-3 text-body text-ink2">{data.log_entries.length} meals logged in {day} {day === 1 ? 'day' : 'days'}.</p>
        </section>

        <section className="border-t border-line1 pt-5">
          <div className="flex items-center justify-between pb-1.5">
            <h2 className="label">Your regulars</h2>
            {regulars.length > 0 && <span className="text-caption text-ink3">Tap + to log</span>}
          </div>
          {!regulars.length && <p className="text-body text-ink2">Foods you log often show up here.</p>}
          {regulars.map((r) => (
            <div key={r.food_id} className="flex min-h-13 items-center gap-3">
              <span className="flex min-w-0 flex-1 items-baseline gap-2">
                <span className="truncate text-row">{cap(r.name)}</span>
                <span className="whitespace-nowrap text-small text-ink3">{amountLabel(r)}</span>
              </span>
              <span className="font-mono text-small text-ink2">{fmt(r.kcal)}</span>
              <Button type="button" variant="ring" size="mini" aria-label={`log ${r.name}`} className={`transition-[background-color,border-color,scale] duration-200 ${logged === r.food_id ? 'border-accent bg-accent text-onlight' : ''}`}
                onClick={async () => {
                  const meal = mealFor()
                  const done = await log(today, meal, r.name, (entry_id) => [{ ...r, id: crypto.randomUUID(), entry_id, position: 0, source: 'manual', guessed: false }])
                  setLogged(r.food_id)
                  setTimeout(() => setLogged((id) => (id === r.food_id ? null : id)), 1200)
                  showToast({ text: `Added to ${meal}: ${r.name}`, undo: () => { done.undo(); showToast({ text: 'Undone' }) } })
                }}>
                {logged === r.food_id ? <Check size={14} aria-hidden className="animate-pop" /> : <Plus size={14} aria-hidden />}
              </Button>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-3.5 border-t border-line1 pt-5">
          <h2 className="label">Your rhythm · last 4 weeks</h2>
          <p className="text-lead font-light leading-tight">
            {beat.steadiest
              ? `${cap(beat.steadiest.meal)} is your steadiest meal, around ${atHour(beat.steadiest.hour)}.`
              : 'Log a meal five times and your rhythm shows up here.'}
          </p>
          <div aria-hidden className="relative h-11 border-b border-line2">
            {beat.dots.map((d, i) => (
              <span key={d.id} className={`absolute -ml-[2.5px] h-[5px] w-[5px] rounded-full ${d.meal === beat.steadiest?.meal ? 'bg-accent' : 'bg-ink3'}`}
                style={{ left: `${Math.min(100, Math.max(0, ((d.hour - 6) / 17) * 100))}%`, bottom: 6 + ((i * 13) % 28) }} />
            ))}
          </div>
          <div aria-hidden className="flex justify-between font-mono text-micro text-ink3"><span>6 AM</span><span>NOON</span><span>6 PM</span><span>11 PM</span></div>
        </section>

        {trip && (
          <section aria-label="journey" className="flex flex-col gap-4.5 border-t border-line1 pt-5">
            <p className="text-title">
              {trip.done >= 0.05 && `${trip.done.toFixed(1)} kg ${profile.goal === 'lose' ? 'down' : 'up'}. `}<span className="text-ink3">{trip.toGo ? `${trip.toGo.toFixed(1)} to go.` : 'Goal reached.'}</span>
            </p>
            <div aria-hidden className="relative mx-2.5 h-7">
              <span className="absolute inset-x-0 top-[13px] h-0.5 bg-line1" />
              <span className="absolute left-0 top-[13px] h-0.5 bg-ink" style={{ width: at }} />
              <span className="absolute -left-1 top-[9px] h-2.5 w-2.5 rounded-full bg-ink" />
              <span className="absolute top-1 -ml-2.5 h-5 w-5 rounded-full bg-bg shadow-marker" style={{ left: at }} />
              <span className="absolute -right-1 top-[9px] h-2.5 w-2.5 rounded-full border-[1.5px] border-ink3" />
            </div>
            <dl className="flex justify-between font-mono text-micro uppercase leading-snug text-ink3">
              <div><dt>{shortDate(first, today)}</dt><dd>{trip.start.toFixed(1)}</dd></div>
              <div className="text-center text-ink"><dt>Today</dt><dd>{trip.now.toFixed(1)}</dd></div>
              <div className="text-right"><dt>{cast ? `by ${shortDate(cast.date, today)}` : 'Goal'}</dt><dd>{profile.goal_weight_kg.toFixed(1)}</dd></div>
            </dl>
          </section>
        )}

        {plan && (
          <section className="flex flex-col gap-3 border-t border-line1 pt-5">
            <div className="flex items-center justify-between">
              <h2 className="label">Your plan</h2>
              <button type="button" onClick={() => setAdjust(true)} className="hit text-body underline decoration-line3 underline-offset-4">Adjust</button>
            </div>
            <p className="text-[20px] leading-snug">
              {fmt(plan.row.steady.kcal)} kcal a day{profile.goal === 'maintain' ? ', holding steady.' : `, ${profile.goal === 'lose' ? 'losing' : 'gaining'} about ${rate.toFixed(2)} kg a week.`}
              {plan.row.pattern === 'cycling' && ' Carb cycling is on.'}
            </p>
            <p className="font-mono text-caption uppercase text-ink2">Protein {plan.macros.protein} g · carbs {plan.macros.carbs} g · fat {plan.macros.fat} g</p>
          </section>
        )}

        {marks.length > 0 && (
          <section className="border-t border-line1 pt-4">
            <h2 className="label pb-1.5">Milestones</h2>
            <ul>
              {marks.map((m) => (
                <li key={m.title} className="flex min-h-10 items-center gap-3">
                  <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${m.date ? 'bg-accent' : 'border-[1.5px] border-dots'}`} />
                  <span className={`flex-1 text-item ${m.date ? '' : 'text-ink3'}`}>{m.title}</span>
                  <span className="label">{m.date ? shortDate(m.date, today) : ''}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {sheet}
    </>
  )
}
