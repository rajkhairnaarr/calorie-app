import { ArtCard, TopRow } from '../components/ArtCard'
import { MacroBars } from '../components/MacroBars'
import { fmt, type ScreenProps } from '../components/stats/common'
import { LinkCard } from '../components/stats/LinkCard'
import { WeekStrip } from '../components/stats/WeekStrip'
import { useData } from '../data/context'
import { addDays, parseDate, weekday } from '../lib/dates'
import { DAY_LABEL, planFor } from '../lib/targets'
import { dayTotals, NO_MACROS } from '../lib/totals'
import { useToday } from '../lib/useToday'

const CARB_TAG = { high: 'high today', low: 'low today', steady: 'steady' }

export function Day({ initial, onSettings }: ScreenProps) {
  const { data } = useData()
  const today = useToday()
  const plan = planFor(data.targets, today)
  const totals = dayTotals(data.log_entries, data.log_items)
  const eaten = totals.get(today) ?? NO_MACROS
  const name = parseDate(today).toLocaleDateString('en-IN', { weekday: 'long' }).toLowerCase()
  const kcal = Math.round(eaten.kcal)
  const over = plan ? kcal - plan.macros.kcal : 0
  const next = planFor(data.targets, addDays(today, 1))

  return (
    <>
      <ArtCard slot={1} height={290}>
        <TopRow label="today" initial={initial} onAvatar={onSettings} />
        <div className="min-h-6 flex-1" />
        {!plan ? (
          <>
            <p className="text-eyebrow text-white/90">{name}</p>
            <h1 className="mt-2 text-headline">no plan yet</h1>
            <button type="button" onClick={onSettings} className="btn-primary mt-4">set up your plan</button>
          </>
        ) : over > 0 ? (
          <>
            <p className="text-eyebrow text-white/90">{name} · {DAY_LABEL[plan.type]} · {fmt(kcal)} of {fmt(plan.macros.kcal)} kcal</p>
            <h1 className="mt-2 text-headline">{fmt(over)} above plan today</h1>
            <p className="mt-2 text-body text-white/90">one day barely moves your trend. tomorrow’s plan stays the same.</p>
          </>
        ) : (
          <>
            <p className="text-eyebrow text-white/90">{name} · {DAY_LABEL[plan.type]}</p>
            <h1 className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5">
              <span className="text-display">{fmt(-over)}</span>
              <span className="text-[17px] font-medium leading-tight">kcal left of {fmt(plan.macros.kcal)}</span>
            </h1>
            {!totals.has(today) && <p className="mt-2 text-body text-white/90">nothing logged yet today.</p>}
          </>
        )}
      </ArtCard>

      {plan && (
        <>
          <WeekStrip targets={data.targets} monday={addDays(today, -weekday(today))} today={today} />
          <div className="shrink-0 px-5.5 pt-5">
            <MacroBars eaten={eaten} plan={plan.macros} layout="stack" carbsTag={CARB_TAG[plan.type]} />
          </div>
        </>
      )}

      {next && (
        <div className="mt-auto flex shrink-0 flex-col px-5.5 pb-3.5 pt-5">
          <LinkCard
            label="tomorrow"
            value={`${next.type === 'steady' ? 'steady' : `${next.type}-carb`} · ${fmt(next.macros.kcal)} kcal · ${next.macros.carbs} g carbs`}
          />
        </div>
      )}
    </>
  )
}
