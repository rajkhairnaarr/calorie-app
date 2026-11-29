import { useState } from 'react'
import { amountLabel, MEALS } from '../../lib/logging'
import { sumMacros } from '../../lib/totals'
import type { LogItem, Meal } from '../../lib/types'

type Props = {
  rows: Record<Meal, LogItem[]>
  /** meal to open by default: the one last logged */
  latest: Meal | undefined
  upNext: Meal | undefined
  changed: Set<string>
  reading: { meal: Meal; text: string } | null
  onItem: (item: LogItem) => void
}

const dashed = 'bg-[repeating-linear-gradient(180deg,#4a4a44_0_4px,transparent_4px_8px)]'

export function Timeline({ rows, latest, upNext, changed, reading, onItem }: Props) {
  const [open, setOpen] = useState<Partial<Record<Meal, boolean>>>({})
  const shown = MEALS.filter((m) => rows[m].length || m === upNext || m === reading?.meal)
  return (
    <ol className="flex flex-col">
      {shown.map((meal, n) => {
        const items = rows[meal]
        const busy = reading?.meal === meal
        const done = items.length > 0
        const expanded = done && (open[meal] ?? meal === latest)
        const last = n === shown.length - 1
        const nextDone = !last && rows[shown[n + 1]].length > 0
        return (
          <li key={meal} className="grid grid-cols-[26px_1fr] gap-x-3">
            <div aria-hidden className="flex flex-col items-center">
              {done ? (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[12px] font-bold text-onlight">✓</span>
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-ink"><span className="h-[7px] w-[7px] rounded-full bg-ink" /></span>
              )}
              {!last && <span className={`w-0.5 flex-1 ${nextDone ? 'bg-ink' : dashed}`} />}
            </div>
            <div className="flex min-w-0 flex-col pb-4 pt-1">
              {done ? (
                <button type="button" aria-expanded={expanded} onClick={() => setOpen({ ...open, [meal]: !expanded })} className="hit flex w-full items-baseline justify-between gap-2 text-left">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="text-item">{meal}</span>
                    {!expanded && <span className="truncate text-small text-ink3">{items.map((i) => i.name).join(', ')}</span>}
                  </span>
                  <span className="text-[15px] font-semibold leading-none">{Math.round(sumMacros(items).kcal)}</span>
                </button>
              ) : (
                <div className="flex items-baseline justify-between">
                  <span className="text-item">{meal}</span>
                  {!busy && <span className="text-small text-ink3">up next</span>}
                </div>
              )}
              {expanded && (
                <ul className="mt-1 flex flex-col">
                  {items.map((i) => (
                    <li key={i.id}>
                      <button type="button" onClick={() => onItem(i)}
                        className={`flex min-h-11 w-full animate-rise items-center justify-between gap-3 text-left text-small text-ink2 ${changed.has(i.id) ? '-mx-[9px] w-[calc(100%+18px)] rounded-row bg-tint px-[9px]' : ''}`}>
                        <span>
                          {i.name} · {changed.has(i.id) ? `changed to ${amountLabel(i)}` : amountLabel(i)}
                          {!i.food_id ? <span className="text-ink"> · not found, tap to pick</span> : i.guessed && <span className="text-ink3"> · guessed</span>}
                        </span>
                        <span>{i.food_id ? Math.round(i.kcal) : '?'}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {busy && <p role="status" className="mt-2 text-small text-ink3">reading “{reading.text}”…</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
