import { Plus } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Segmented } from '../components/Segmented'
import { CalorieChart } from '../components/stats/CalorieChart'
import { fmt } from '../components/stats/common'
import { WeekStrip } from '../components/stats/WeekStrip'
import { WeighSheet } from '../components/stats/WeighSheet'
import { WeightChart } from '../components/stats/WeightChart'
import { useData } from '../data/context'
import { addDays, localDate, weekday } from '../lib/dates'
import { planFor } from '../lib/targets'
import { dayTotals, sumMacros } from '../lib/totals'
import { calorieBars, dailyTrend, forecast, shortDate, waterLine, weeklyRate } from '../lib/trend'
import { useToday } from '../lib/useToday'
import { Button } from '@/components/ui/button'

const WEIGHT_RANGES = ['30d', '90d', 'all'] as const
const RANGES = ['7d', '30d', '90d'] as const

export function Progress() {
  const { data, put } = useData()
  const [weightRange, setWeightRange] = useState<(typeof WEIGHT_RANGES)[number]>('90d')
  const [range, setRange] = useState<(typeof RANGES)[number]>('7d')
  const [open, setOpen] = useState(false)
  const today = useToday()
  const profile = data.profiles[0]
  const series = dailyTrend(data.weight_logs, today)
  const now = series.at(-1)
  const weighIns = series.filter((d) => d.scale !== null).length
  const rate = weeklyRate(series)
  const goal = profile && profile.goal !== 'maintain' ? profile.goal_weight_kg : null
  const cast = now && profile
    ? forecast({ trend: now.trend, rate, goalWeight: profile.goal_weight_kg, goal: profile.goal, weighIns, today })
    : null
  const water = now ? waterLine(now.scale, now.trend, planFor(data.targets, addDays(today, -1))?.type) : null
  const todayLog = data.weight_logs.filter((l) => l.local_date === today).at(-1)

  const reached = !!now && goal !== null && (profile.goal === 'lose' ? now.trend <= goal : now.trend >= goal)

  const why =
    weighIns < 10 ? 'Keep logging, the forecast appears after about 10 weigh-ins.'
    : goal === null ? 'You’re maintaining, so there’s no goal date.'
    : reached ? `You’ve reached ${goal} kg. edit your plan to set a new goal.`
    : rate === null ? 'Keep logging, the forecast needs about two weeks of history.'
    : `No forecast right now: your trend isn’t moving towards ${goal} kg.`

  const count = parseInt(range, 10)
  const totals = dayTotals(data.log_entries, data.log_items)
  const days = Array.from({ length: count }, (_, i) => {
    const date = addDays(today, i - count + 1)
    return { date, total: totals.get(date), plan: planFor(data.targets, date)?.macros }
  })
  const logged = days.filter((d) => d.total)
  const sum = sumMacros(logged.map((d) => d.total!))
  const average = (k: 'kcal' | 'protein' | 'carbs') => sum[k] / (logged.length || 1)
  const bars = calorieBars(days.map((d) => ({ date: d.date, eaten: d.total?.kcal ?? null, plan: d.plan?.kcal ?? null })), count === 90 ? 7 : 1)

  const facts = [
    ...(goal !== null && now ? [['To go', reached ? 'Reached' : `${Math.abs(now.trend - goal).toFixed(1)} kg`]] : []),
    ...(rate !== null ? [['Pace, last 2 weeks', Math.abs(rate) < 0.005 ? 'Holding steady' : `${Math.abs(rate).toFixed(2)} kg/wk ${rate > 0 ? 'down' : 'up'}`]] : []),
    ...(cast ? [[`Reaching ${goal} kg`, `around ${shortDate(cast.date, today)}`]] : []),
  ]

  // the last two weeks as slots: a filled dot for each morning weighed
  const slots = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(today, i - 13)
    return { date, weighed: data.weight_logs.some((l) => l.local_date === date) }
  })

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6">
      <section aria-label="weight" className="relative isolate flex flex-col gap-2 px-6 pb-5 pt-2" style={{ '--heat': 0.35 } as CSSProperties}>
        <div aria-hidden className="dot-field" />
        <span className="label flex h-11 items-center">Trend weight{weighIns > 0 && ` · ${weighIns} weigh-in${weighIns === 1 ? '' : 's'}`}</span>
        {now ? (
          <h1 className="flex items-baseline gap-3">
            <span className="font-dot text-[88px] font-extrabold leading-[0.8] tracking-[-0.03em]">{now.trend.toFixed(1)}</span>
            <span className="text-item text-ink2">kg</span>
          </h1>
        ) : (
          <>
            <h1 className="h-page">No weigh-ins yet.</h1>
            <p className="text-body text-ink2">Log today’s weight to start your trend.</p>
          </>
        )}
        {water && (
          <p className="pt-2 text-small text-ink2">
            The scale says {now!.scale!.toFixed(1)} today. That’s probably {water === 'carbs' ? 'water from yesterday’s carbs' : 'day-to-day water swing'}, so the trend barely moved.
          </p>
        )}
      </section>

      {now && weighIns < 3 && (
        <section aria-label="last two weeks" className="flex flex-col gap-3 px-6">
          <ol aria-hidden className="flex justify-between">
            {slots.map((d) => (
              <li key={d.date} className={`h-2.5 w-2.5 rounded-full ${d.weighed ? 'bg-ink' : 'border border-line3'} ${d.date === today ? 'ring-1 ring-accent ring-offset-2 ring-offset-bg' : ''}`} />
            ))}
          </ol>
          <div aria-hidden className="flex justify-between font-mono text-micro text-ink3"><span>2 weeks ago</span><span>Today</span></div>
          <p className="text-small text-ink2">
            {weighIns === 1 ? 'One weigh-in so far.' : 'Two weigh-ins so far.'} The trend line draws itself from the third. Weigh in after waking, before breakfast, so mornings compare.
          </p>
        </section>
      )}

      {now && (
        <>
          {weighIns >= 3 && (
            <>
              <div className="px-6"><Segmented label="weight range" options={WEIGHT_RANGES} value={weightRange} onChange={setWeightRange} /></div>
              <WeightChart series={series} days={weightRange === 'all' ? null : parseInt(weightRange, 10)} goal={goal} cast={cast} rate={rate} />
            </>
          )}
          <dl className="px-6 pt-4">
            {facts.map(([label, value]) => (
              <div key={label} className="flex min-h-13 items-center justify-between gap-3 border-t border-line1">
                <dt className="text-body text-ink2">{label}</dt>
                <dd className="text-lead font-light">{value}</dd>
              </div>
            ))}
          </dl>
          {cast
            ? <p className="px-6 text-caption text-ink3">Likely between {shortDate(cast.early, today)} and {shortDate(cast.late, today)}. This updates as your trend changes.</p>
            : <p className="px-6 pt-2 text-small text-ink2">{why}</p>}
        </>
      )}

      <div className="px-6 pt-5">
        <Button type="button" onClick={() => setOpen(true)} className="gap-2">
          <Plus size={18} aria-hidden />{todayLog ? 'Change today’s weight' : 'Log today’s weight'}
        </Button>
      </div>

      <section className="mx-6 mt-7 border-t border-line1 pt-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="label">Calories vs plan</h2>
          <Segmented label="range" options={RANGES} value={range} onChange={setRange} />
        </div>
        <p className="pt-3 text-lead font-light leading-tight">
          {logged.length ? `${fmt(average('kcal'))} kcal on an average logged day.` : 'Nothing logged yet.'}
        </p>
        {logged.length > 0 && <p className="label pt-2">Protein {fmt(average('protein'))} g · carbs {fmt(average('carbs'))} g</p>}
      </section>
      <CalorieChart bars={bars} today={today} range={count} />

      {planFor(data.targets, today) && <WeekStrip targets={data.targets} monday={addDays(today, -weekday(today))} today={today} />}

      {open && (
        <WeighSheet
          initial={todayLog?.kg ?? now?.scale ?? [...series].reverse().find((d) => d.scale !== null)?.scale ?? profile?.weight_kg ?? 70}
          date={shortDate(today, today)}
          onClose={() => setOpen(false)}
          onSave={(kg) => {
            // local_date is re-read here in case midnight passed while the sheet was open
            const date = localDate()
            const existing = data.weight_logs.filter((l) => l.local_date === date).at(-1)
            void put('weight_logs', [{ id: existing?.id ?? crypto.randomUUID(), local_date: date, kg }])
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}
