import { useState } from 'react'
import { ArtCard, TopRow } from '../components/ArtCard'
import { Segmented } from '../components/Segmented'
import type { ScreenProps } from '../components/stats/common'
import { WeighSheet } from '../components/stats/WeighSheet'
import { WeightChart } from '../components/stats/WeightChart'
import { useData } from '../data/context'
import { addDays, localDate } from '../lib/dates'
import { planFor } from '../lib/targets'
import { dailyTrend, forecast, shortDate, waterLine, weeklyRate } from '../lib/trend'
import { useToday } from '../lib/useToday'

const RANGES = ['30d', '90d', 'all'] as const

export function Weight({ initial, onSettings }: ScreenProps) {
  const { data, put } = useData()
  const [range, setRange] = useState<(typeof RANGES)[number]>('90d')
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
    weighIns < 10 ? 'keep logging, the forecast appears after about 10 weigh-ins.'
    : goal === null ? 'you’re maintaining, so there’s no goal date.'
    : reached ? `you’ve reached ${goal} kg. edit your plan to set a new goal.`
    : rate === null ? 'keep logging, the forecast needs about two weeks of history.'
    : `no forecast right now: your trend isn’t moving towards ${goal} kg.`

  return (
    <>
      <ArtCard slot={3} height={300} position="center 60%">
        <TopRow label="weight" initial={initial} onAvatar={onSettings} />
        <div className="min-h-6 flex-1" />
        {now ? (
          <>
            <p className="text-eyebrow text-white/90">
              trend weight
              {rate !== null && (Math.abs(rate) < 0.005 ? ' · holding steady' : ` · ${rate > 0 ? 'down' : 'up'} ${Math.abs(rate).toFixed(2)} kg a week`)}
            </p>
            <h1 className="mt-1.5 flex items-baseline gap-2">
              <span className="text-display">{now.trend.toFixed(1)}</span>
              <span className="text-[20px] font-medium">kg</span>
            </h1>
            {water && (
              <p className="mt-2 text-small !leading-[1.4] text-white/90">
                the scale says {now.scale!.toFixed(1)} today. that’s probably {water === 'carbs' ? 'water from yesterday’s carbs' : 'day-to-day water swing'}, so the trend barely moved.
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-eyebrow text-white/90">trend weight</p>
            <h1 className="mt-2 text-headline">no weigh-ins yet</h1>
            <p className="mt-2 text-body text-white/90">log today’s weight to start your trend.</p>
          </>
        )}
      </ArtCard>

      {now && (
        <>
          <div className="flex shrink-0 items-center justify-between px-5.5 pt-4.5">
            <h2 className="text-item">trend and forecast</h2>
            <Segmented label="range" options={RANGES} value={range} onChange={setRange} />
          </div>

          <WeightChart series={series} days={range === 'all' ? null : parseInt(range, 10)} goal={goal} cast={cast} rate={rate} />

          <div className="mx-5.5 mt-4 flex shrink-0 flex-col gap-1.5 rounded-cardlg bg-tint px-4.5 py-4">
            {cast ? (
              <>
                <p className="text-caption text-ink2">at this pace you reach {goal} kg around</p>
                <p className="text-[24px] font-bold leading-none">{shortDate(cast.date, today)}</p>
                <p className="text-caption !font-normal !leading-[1.35] text-ink2">
                  likely between {shortDate(cast.early, today)} and {shortDate(cast.late, today)}. this updates as your trend changes.
                </p>
              </>
            ) : (
              <p className="text-small text-ink2">{why}</p>
            )}
          </div>
        </>
      )}

      <div className="mt-auto shrink-0 px-5.5 pb-3 pt-4">
        <button type="button" onClick={() => setOpen(true)} className="flex h-[54px] w-full items-center rounded-full bg-surface pl-5 pr-[7px] text-left">
          <span className="flex-1 text-body font-medium text-ink2">{todayLog ? 'change today’s weight' : 'log today’s weight'}</span>
          <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-[20px] font-bold text-onlight">+</span>
        </button>
      </div>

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
    </>
  )
}
