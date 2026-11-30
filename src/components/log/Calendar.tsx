import { useState } from 'react'
import { addDays, localDate, parseDate, weekday } from '../../lib/dates'
import { planFor } from '../../lib/targets'
import type { Macros, TargetRow } from '../../lib/types'
import { Sheet } from '../Sheet'
import { Button } from '@/components/ui/button'

type Props = {
  selected: string
  today: string
  totals: Map<string, Macros>
  targets: TargetRow[]
  onPick: (date: string) => void
  onClose: () => void
}

export function Calendar({ selected, today, totals, targets, onPick, onClose }: Props) {
  const [month, setMonth] = useState(() => `${selected.slice(0, 7)}-01`)
  const first = parseDate(month)
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const dates = Array.from({ length: days }, (_, i) => addDays(month, i))
  const elapsed = dates.filter((d) => d <= today)
  const shift = (n: number) => setMonth(localDate(new Date(first.getFullYear(), first.getMonth() + n, 1)))
  const atLatest = month.slice(0, 7) >= today.slice(0, 7)

  const week = Array.from({ length: weekday(today) + 1 }, (_, i) => totals.get(addDays(today, -i))).filter((m): m is Macros => !!m)
  const average = week.length ? Math.round(week.reduce((a, m) => a + m.kcal, 0) / week.length) : null
  const arrow = 'hit flex h-10 w-10 items-center justify-center rounded-full border border-active disabled:text-line3'

  return (
    <Sheet label="calendar" from="top" onClose={onClose}>
      <div className="flex items-center justify-between">
        <button type="button" aria-label="previous month" className={arrow} onClick={() => shift(-1)}>‹</button>
        <div className="flex flex-col items-center gap-1">
          <h2 className="font-serif text-[22px] font-light leading-none">{first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
          <span className="text-caption text-ink3">{elapsed.filter((d) => totals.has(d)).length} of {elapsed.length} days logged</span>
        </div>
        <button type="button" aria-label="next month" className={arrow} disabled={atLatest} onClick={() => shift(1)}>›</button>
      </div>
      <div aria-hidden className="grid grid-cols-7 text-center text-micro text-ink3">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: weekday(month) }, (_, i) => <span key={i} />)}
        {dates.map((d) => {
          const high = planFor(targets, d)?.type === 'high'
          const isToday = d === today
          const logged = totals.has(d)
          const ring = !isToday ? '' : high ? 'outline outline-2 outline-offset-2 outline-ink' : 'shadow-[inset_0_0_0_2px_#f2f1ee]'
          return (
            <button key={d} type="button" disabled={d > today} aria-current={d === selected ? 'date' : undefined}
              aria-label={`${parseDate(d).getDate()}${high ? ', high-carb day' : ''}${logged ? ', logged' : ''}${isToday ? ', today' : ''}`}
              onClick={() => onPick(d)} className="flex h-11 flex-col items-center justify-center gap-[3px] disabled:text-ink3">
              <span className={`flex h-[34px] w-[34px] items-center justify-center rounded-full text-body ${high ? 'bg-lime text-onlight' : ''} ${ring}`}>{parseDate(d).getDate()}</span>
              <span className={`h-1 w-1 rounded-full ${logged ? 'bg-ink' : ''}`} />
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-4 px-1 text-micro text-ink2">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-lime" />High-carb day</span>
        <span className="flex items-center gap-1.5"><span className="h-[5px] w-[5px] rounded-full bg-ink" />Logged</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-ink" />Today</span>
      </div>
      {average !== null && (
        <div className="flex justify-between rounded-card bg-tint px-4 py-3 text-small">
          <span className="text-ink2">This week averaged</span>
          <span className="font-bold">{average.toLocaleString('en-IN')} kcal/day</span>
        </div>
      )}
      <Button type="button" onClick={() => onPick(today)}>Back to today</Button>
    </Sheet>
  )
}
