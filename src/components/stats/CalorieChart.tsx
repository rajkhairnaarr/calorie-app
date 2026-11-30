import { parseDate } from '../../lib/dates'
import { shortDate, type Bar } from '../../lib/trend'
import { fmt } from './common'

// hand-drawn rather than Recharts: hatched caps and per-bar plan ticks are plain boxes in the design
const HEIGHT = 170

export function CalorieChart({ bars, today, range }: { bars: Bar[]; today: string; range: number }) {
  const top = Math.max(1, ...bars.flatMap((b) => [b.eaten ?? 0, b.plan ?? 0]))
  const px = (n: number) => (n / top) * HEIGHT
  const week = range === 7
  const gap = week ? 'gap-2.5' : range === 30 ? 'gap-0.5' : 'gap-1.5'

  return (
    <figure className="m-0 shrink-0 px-6 pt-4.5">
      <ul className={`flex ${gap}`}>
        {bars.map((b, i) => {
          const eaten = b.eaten ?? 0
          const base = b.plan === null ? eaten : Math.min(eaten, b.plan)
          const day = parseDate(b.date).toLocaleDateString('en-IN', { weekday: 'long' }).toLowerCase()
          const above = b.plan === null ? 0 : Math.round(eaten - b.plan)
          return (
            <li key={b.date} className="relative flex min-w-0 flex-1 flex-col items-center gap-2">
              <div aria-hidden className="relative flex h-[180px] w-full flex-col justify-end">
                <div className={`flex flex-col overflow-hidden ${week ? 'rounded-b-[5px] rounded-t-[9px]' : 'rounded-t-[3px]'}`}>
                  <div className="bg-hatch" style={{ height: px(eaten - base) }} />
                  <div className={b.date === today ? 'bg-ink' : 'bg-ink2/70'} style={{ height: px(base) }} />
                </div>
                {b.plan !== null && (
                  <div className={`absolute h-0.5 bg-ink3 shadow-[0_0_0_1.5px_#0e0e0d] ${week ? '-inset-x-1' : 'inset-x-0'}`} style={{ bottom: px(b.plan) }} />
                )}
              </div>
              {week && <span aria-hidden className={`text-micro text-ink2 ${b.date === today ? '!font-bold' : ''}`}>{day[0].toUpperCase()}</span>}
              <span className="sr-only">
                {range === 90 ? `week from ${shortDate(b.date, today)}` : week ? day : shortDate(b.date, today)}:{' '}
                {b.eaten === null ? 'nothing logged' : `${fmt(eaten)} kcal`}
                {b.plan !== null && `, plan ${fmt(b.plan)}`}
                {above > 0 && `, ${fmt(above)} above plan`}
                {i === bars.length - 1 && range !== 90 && ', today'}
              </span>
            </li>
          )
        })}
      </ul>
      {!week && (
        <div aria-hidden className="flex justify-between pt-2 text-micro text-ink2">
          <span>{shortDate(bars[0].date, today)}</span>
          {range === 90 && <span>Weekly averages</span>}
          <span className="font-bold">Today</span>
        </div>
      )}
      <figcaption className="flex gap-3.5 pt-3.5 text-micro text-ink2">
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-ink2/70" />Eaten</span>
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-hatch" />Above plan</span>
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-3.5 bg-ink3" />Plan for that {range === 90 ? 'week' : 'day'}</span>
      </figcaption>
    </figure>
  )
}
