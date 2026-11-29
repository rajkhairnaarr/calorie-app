import type { LogEntry, LogItem, Macros } from './types'

export const NO_MACROS: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 }

export const sumMacros = (rows: Macros[]): Macros =>
  rows.reduce(
    (a, r) => ({ kcal: a.kcal + r.kcal, protein: a.protein + r.protein, carbs: a.carbs + r.carbs, fat: a.fat + r.fat }),
    NO_MACROS,
  )

/** Eaten per local_date. Days with nothing logged are absent. */
export function dayTotals(entries: LogEntry[], items: LogItem[]): Map<string, Macros> {
  const dateOf = new Map(entries.map((e) => [e.id, e.local_date]))
  const out = new Map<string, Macros>()
  for (const i of items) {
    const date = dateOf.get(i.entry_id)
    if (date) out.set(date, sumMacros([out.get(date) ?? NO_MACROS, i]))
  }
  return out
}
