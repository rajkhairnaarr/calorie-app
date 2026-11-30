// The "You" tab: journey, eating rhythm and milestones. Pure: "today" is always passed in.
import { addDays } from './dates'
import type { TrendDay } from './trend'
import type { Goal, LogEntry, Meal } from './types'

export function journey(series: TrendDay[], goal: Goal, goalWeight: number) {
  if (!series.length || goal === 'maintain') return null
  const sign = goal === 'lose' ? 1 : -1
  const start = series[0].trend
  const now = series[series.length - 1].trend
  const done = Math.max(0, (start - now) * sign)
  const toGo = Math.max(0, (now - goalWeight) * sign)
  return { start, now, done, toGo, frac: done + toGo ? done / (done + toGo) : 1 }
}

/** whole kilos moved towards the goal, by the trend */
export const kilos = (series: TrendDay[], goal: Goal) =>
  !series.length || goal === 'maintain' ? 0 : Math.max(0, Math.floor((series[0].trend - series[series.length - 1].trend) * (goal === 'lose' ? 1 : -1)))

export type Milestone = { title: string; date: string | null }

export function milestones(series: TrendDay[], entries: LogEntry[], goal: Goal, goalWeight: number): Milestone[] {
  const out: Milestone[] = []
  const sign = goal === 'lose' ? 1 : -1
  if (series.length) out.push({ title: 'First weigh-in', date: series[0].date })
  const kilo = goal === 'maintain' ? undefined : series.find((d) => (series[0].trend - d.trend) * sign >= 1)
  if (kilo) out.push({ title: `First kilo ${goal === 'lose' ? 'down' : 'up'}`, date: kilo.date })
  const logged = [...new Set(entries.map((e) => e.local_date))].sort()
  if (logged[27]) out.push({ title: '4 weeks of logging', date: logged[27] })
  out.sort((a, b) => a.date!.localeCompare(b.date!))
  if (series.length && goal !== 'maintain') {
    const now = series[series.length - 1].trend
    const next = goal === 'lose' ? Math.max(goalWeight, Math.ceil(now) - 1) : Math.min(goalWeight, Math.floor(now) + 1)
    if ((now - next) * sign > 0) out.push({ title: `Next: ${next} kg`, date: null })
  }
  return out
}

/** Meal times over the last 4 weeks, and the meal whose time varies least (needs 5 of it). */
export function rhythm(entries: LogEntry[], today: string) {
  const from = addDays(today, -27)
  const dots = entries
    .filter((e) => e.local_date >= from && e.local_date <= today)
    .map((e) => {
      const t = new Date(e.created_at)
      return { id: e.id, meal: e.meal, hour: t.getHours() + t.getMinutes() / 60 }
    })
  let steadiest: { meal: Meal; hour: number; spread: number } | null = null
  for (const meal of ['breakfast', 'lunch', 'snack', 'dinner'] as Meal[]) {
    const hours = dots.filter((d) => d.meal === meal).map((d) => d.hour)
    if (hours.length < 5) continue
    const hour = hours.reduce((a, b) => a + b, 0) / hours.length
    const spread = Math.sqrt(hours.reduce((a, h) => a + (h - hour) ** 2, 0) / hours.length)
    if (!steadiest || spread < steadiest.spread) steadiest = { meal, hour, spread }
  }
  return { dots, steadiest }
}
