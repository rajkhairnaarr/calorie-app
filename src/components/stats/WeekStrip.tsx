import { addDays, parseDate } from '../../lib/dates'
import { planFor } from '../../lib/targets'
import type { DayType, TargetRow } from '../../lib/types'
import { fmt } from './common'

const BAR: Record<DayType, string> = { high: 'h-[72px] bg-ink', low: 'h-10 border-[1.5px] border-line3', steady: 'h-14 bg-steady' }

export function WeekStrip({ targets, monday, today }: { targets: TargetRow[]; monday: string; today: string }) {
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i)
    const long = parseDate(date).toLocaleDateString('en-IN', { weekday: 'long' }).toLowerCase()
    return { date, long, type: planFor(targets, date)!.type }
  })
  const high = week.filter((d) => d.type === 'high').length
  const low = week.filter((d) => d.type === 'low').length
  const plan = planFor(targets, today)!
  const cycling = plan.type !== 'steady'

  return (
    <section className="mx-6 mt-7 flex shrink-0 flex-col gap-3 border-t border-line1 pt-5">
      <div className="flex items-baseline justify-between">
        <h2 className="label">This week</h2>
        <span className="text-caption text-ink3">{high || low ? `${high} high · ${low} low` : 'Same every day'}</span>
      </div>
      {cycling && <ul className="grid h-[92px] grid-cols-7 items-end gap-1.5">
        {week.map((d) => {
          const now = d.date === today
          // a white ring is invisible on a white bar, so today + high-carb gets an outer ring
          const ring = !now ? '' : d.type === 'high' ? '!h-[68px] mx-0.5 mt-0.5 ring-2 ring-ink ring-offset-2 ring-offset-bg' : '!border-2 !border-ink'
          return (
            <li key={d.date} aria-current={now ? 'date' : undefined} className="relative flex flex-col items-stretch gap-1.5">
              <span aria-hidden className={`rounded-bar ${BAR[d.type]} ${ring}`} />
              <span aria-hidden className={`text-center text-[13px] leading-none ${now ? 'font-bold' : 'font-medium'}`}>{d.long[0].toUpperCase()}</span>
              <span className="sr-only">{d.long}: {d.type === 'steady' ? 'steady' : `${d.type}-carb`} day{now ? ', today' : ''}</span>
            </li>
          )
        })}
      </ul>}
      <p className="text-small !leading-[1.4] text-ink2">
        {cycling
          ? `More carbs on high days, fewer on low days. Your weekly average stays at ${fmt(plan.row.steady.kcal)} kcal.`
          : 'Steady plan: the same targets every day. You can switch to carb cycling in Adjust plan on You.'}
      </p>
    </section>
  )
}
