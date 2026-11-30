import { useState } from 'react'
import { ArtCard, TopRow } from '../components/ArtCard'
import { Segmented } from '../components/Segmented'
import { CalorieChart } from '../components/stats/CalorieChart'
import { fmt, type ScreenProps } from '../components/stats/common'
import { LinkCard } from '../components/stats/LinkCard'
import { useData } from '../data/context'
import { addDays } from '../lib/dates'
import { planFor } from '../lib/targets'
import { dayTotals, sumMacros } from '../lib/totals'
import { calorieBars, dailyTrend, weeklyRate } from '../lib/trend'
import type { Macros } from '../lib/types'
import { useToday } from '../lib/useToday'

const RANGES = ['7d', '30d', '90d'] as const

function verdict(eaten: number, plan: number) {
  const diff = eaten / plan - 1
  if (Math.abs(diff) <= 0.05) return 'right around your plan'
  return diff > 0 ? 'above your plan on average' : 'below your plan on average'
}

export function Trends({ initial, onSettings }: ScreenProps) {
  const { data } = useData()
  const [range, setRange] = useState<(typeof RANGES)[number]>('7d')
  const count = parseInt(range, 10)
  const today = useToday()
  const totals = dayTotals(data.log_entries, data.log_items)

  const days = Array.from({ length: count }, (_, i) => {
    const date = addDays(today, i - count + 1)
    return { date, total: totals.get(date), plan: planFor(data.targets, date)?.macros }
  })
  const logged = days.filter((d) => d.total)
  const avg = (rows: Macros[]) => {
    const s = sumMacros(rows)
    const n = rows.length || 1
    return { kcal: s.kcal / n, protein: s.protein / n, carbs: s.carbs / n, fat: s.fat / n }
  }
  const eaten = avg(logged.map((d) => d.total!))
  const plans = logged.flatMap((d) => (d.plan ? [d.plan] : []))
  const plan = plans.length ? avg(plans) : null
  const bars = calorieBars(days.map((d) => ({ date: d.date, eaten: d.total?.kcal ?? null, plan: d.plan?.kcal ?? null })), count === 90 ? 7 : 1)

  const rate = weeklyRate(dailyTrend(data.weight_logs, today))
  const trendText =
    rate === null ? (data.weight_logs.length ? 'keep logging to see your rate' : 'no weigh-ins yet')
    : Math.abs(rate) < 0.005 ? 'holding steady'
    : `${rate > 0 ? 'down' : 'up'} ${Math.abs(rate).toFixed(2)} kg a week`

  return (
    <>
      <ArtCard slot={2} height={250} position="right center">
        <TopRow label="trends" initial={initial} onAvatar={onSettings} />
        <div className="min-h-6 flex-1" />
        <p className="text-eyebrow text-white/90">
          last {count} days{logged.length > 0 && ` · average ${fmt(eaten.kcal)} kcal`}
        </p>
        <h1 className="mt-2 text-headline">
          {!logged.length ? 'nothing logged yet' : plan ? verdict(eaten.kcal, plan.kcal) : 'no plan to compare yet'}
        </h1>
        {!logged.length && <a href="#/log" className="btn-primary mt-4">log a meal</a>}
      </ArtCard>

      <div className="flex shrink-0 items-center justify-between px-5.5 pt-4.5">
        <h2 className="text-item">calories vs plan</h2>
        <Segmented label="range" options={RANGES} value={range} onChange={setRange} />
      </div>

      <CalorieChart bars={bars} today={today} range={count} />

      {logged.length > 0 && (
        <dl className="grid shrink-0 grid-cols-2 gap-2.5 px-5.5 pt-4.5">
          {(['protein', 'carbs'] as const).map((k) => (
            <div key={k} className="flex flex-col gap-1.5 rounded-card bg-card px-4 py-3.5">
              <dt className="text-caption text-ink3">avg {k}</dt>
              <dd className="text-stat">
                {fmt(eaten[k])} <span className="text-small font-medium text-ink3">{plan ? `/ ${fmt(plan[k])} g` : 'g'}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex shrink-0 flex-col px-5.5 pb-3.5 pt-2.5">
        <LinkCard label="weight trend" value={trendText} href="#/weight" />
      </div>
    </>
  )
}
