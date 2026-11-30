// Turns parsed text and corrections into log rows. Pure: ids are passed in or random.
import type { Correction } from './corrections'
import { addDays } from './dates'
import { macrosFor, portion } from './match'
import { WEIGHT, type Amount, type Parsed } from './parser'
import { NO_MACROS } from './totals'
import type { Food, LogEntry, LogItem, Meal } from './types'

export const MEALS: Meal[] = ['breakfast', 'lunch', 'snack', 'dinner']

/** breakfast before 11:00, lunch to 16:00, snack to 18:30, then dinner */
export function mealFor(d: Date = new Date()): Meal {
  const m = d.getHours() * 60 + d.getMinutes()
  return m < 660 ? 'breakfast' : m < 960 ? 'lunch' : m < 1110 ? 'snack' : 'dinner'
}

/** A parsed phrase becomes a row even when no food matches, so nothing typed disappears. */
export function buildItem(p: Parsed, food: Food | null, guessedMatch: boolean, entry_id: string, position: number): LogItem {
  const base = { id: crypto.randomUUID(), entry_id, position, source: 'parsed' as const }
  if (!food) return { ...base, ...NO_MACROS, food_id: null, name: p.name || p.raw, qty: p.qty, unit: p.unit, grams: p.grams ?? 0, guessed: true }
  const s = portion(food, p)
  return { ...base, ...macrosFor(food, s.grams), food_id: food.id, name: food.name, qty: s.qty, unit: s.unit, grams: s.grams, guessed: s.guessed || guessedMatch }
}

/** The same row with a new amount. Without its food, macros scale with the grams. */
export function withAmount(item: LogItem, food: Food | undefined, a: { qty: number; unit: string }): LogItem {
  const unit = a.unit || item.unit
  const each = unit === item.unit && item.qty ? item.grams / item.qty : null
  const grams = WEIGHT[unit]
    ? a.qty * WEIGHT[unit]
    : (each ?? (food ? portion(food, { qty: a.qty, unit, grams: null, guessed: false }).grams / (a.qty || 1) : item.grams)) * a.qty
  const k = item.grams ? grams / item.grams : 0
  const macros = food
    ? macrosFor(food, grams)
    : { kcal: Math.round(item.kcal * k), protein: item.protein * k, carbs: item.carbs * k, fat: item.fat * k }
  return { ...item, ...macros, qty: a.qty, unit, grams: Math.round(grams), source: 'edited', guessed: false }
}

/** The same amount of a different food. */
export function withFood(item: LogItem, food: Food): LogItem {
  const grams = WEIGHT[item.unit] && item.grams ? item.grams : null
  const s = portion(food, { qty: item.qty, unit: item.unit, grams, guessed: false } as Amount & { guessed: boolean })
  return { ...item, ...macrosFor(food, s.grams), food_id: food.id, name: food.name, qty: s.qty, unit: s.unit, grams: s.grams, source: 'edited', guessed: false }
}

/** Rows after a correction; removed rows are simply absent. `swapTo` is required for a swap. */
export function correct(c: Correction, targets: LogItem[], foodOf: (id: string | null) => Food | undefined, swapTo?: Food): LogItem[] {
  if (c.kind === 'remove') return []
  return targets.map((i) => {
    if (c.kind === 'swap') return swapTo ? withFood(i, swapTo) : i
    if (c.kind === 'set') {
      const food = foodOf(i.food_id)
      // typed "make the rice 150" means grams, but "make it 25" almonds is still a count
      const grams = !c.value.unit && c.value.qty >= 20 && !food?.units.piece
      return withAmount(i, food, grams ? { ...c.value, unit: 'g' } : c.value)
    }
    return withAmount(i, foodOf(i.food_id), { qty: i.qty * c.factor, unit: i.unit })
  })
}

export function amountLabel(i: LogItem): string {
  if (WEIGHT[i.unit]) return `${i.grams} g`
  const count = i.unit ? `${i.qty} ${i.unit}` : `× ${i.qty}`
  return i.grams ? `${count} · ${i.grams} g` : count
}

/** The foods logged most for this meal (null = any) in the last `days`, newest amount of each. */
export function recentFor(meal: Meal | null, today: string, entries: LogEntry[], items: LogItem[], limit = 3, days = 14): LogItem[] {
  const from = addDays(today, -days)
  const stamp = new Map(entries.filter((e) => (!meal || e.meal === meal) && e.local_date >= from && e.local_date <= today).map((e) => [e.id, e.created_at]))
  const seen = new Map<string, { n: number; item: LogItem }>()
  const rows = items.filter((i) => i.food_id && stamp.has(i.entry_id))
  rows.sort((a, b) => stamp.get(a.entry_id)!.localeCompare(stamp.get(b.entry_id)!))
  for (const item of rows) seen.set(item.food_id!, { n: (seen.get(item.food_id!)?.n ?? 0) + 1, item })
  return [...seen.values()].sort((a, b) => b.n - a.n).slice(0, limit).map((s) => s.item)
}
