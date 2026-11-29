// Trend weight, forecast and calorie bars (HANDOFF "Logic"). Pure: "today" is always passed in.
import { addDays, parseDate } from './dates'
import type { DayType, Goal, WeightLog } from './types'

export type TrendDay = { date: string; scale: number | null; trend: number }

/** One row per date from the first weigh-in to today. Missing days carry the trend forward. */
export function dailyTrend(logs: WeightLog[], today: string): TrendDay[] {
  const byDate = new Map(logs.filter((l) => l.local_date <= today).map((l) => [l.local_date, l.kg]))
  const first = [...byDate.keys()].sort()[0]
  const out: TrendDay[] = []
  if (!first) return out
  let trend = byDate.get(first)!
  for (let date = first; date <= today; date = addDays(date, 1)) {
    const scale = byDate.get(date) ?? null
    if (scale !== null) trend += 0.1 * (scale - trend)
    out.push({ date, scale, trend })
  }
  return out
}

/** kg per week over the last 14 days, positive = losing. Null until the series is that long. */
export function weeklyRate(series: TrendDay[]): number | null {
  if (series.length < 15) return null
  return (series[series.length - 15].trend - series[series.length - 1].trend) / 2
}

export const bandHalf = (daysAhead: number) => 0.1 + 0.022 * daysAhead

type ForecastInput = { trend: number; rate: number | null; goalWeight: number; goal: Goal; weighIns: number; today: string }
export type Forecast = { days: number; date: string; early: string; late: string }

export function forecast({ trend, rate, goalWeight, goal, weighIns, today }: ForecastInput): Forecast | null {
  const toGo = trend - goalWeight
  if (goal === 'maintain' || weighIns < 10 || rate === null) return null
  if (Math.abs(rate) < 0.01 || Math.sign(toGo) !== Math.sign(rate)) return null
  const days = Math.round((toGo / rate) * 7)
  const spread = Math.round(days * 0.22)
  return { days, date: addDays(today, days), early: addDays(today, days - spread), late: addDays(today, days + spread) }
}

/** Why today's scale differs from the trend, or null when it is within 0.5 kg. No sodium data is stored. */
export function waterLine(scale: number | null, trend: number, yesterday: DayType | undefined): 'carbs' | 'swing' | null {
  if (scale === null || Math.abs(scale - trend) <= 0.5) return null
  return yesterday === 'high' && scale > trend ? 'carbs' : 'swing'
}

export type Bar = { date: string; eaten: number | null; plan: number | null }

const mean = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : null)

/** Groups days into bars of `size`, counted back from the newest. Averages cover logged days only. */
export function calorieBars(days: Bar[], size: number): Bar[] {
  const out: Bar[] = []
  for (let end = days.length; end > 0; end -= size) {
    const chunk = days.slice(Math.max(0, end - size), end)
    const logged = chunk.filter((d) => d.eaten !== null)
    const planned = (logged.length ? logged : chunk).flatMap((d) => (d.plan === null ? [] : [d.plan]))
    out.unshift({ date: chunk[0].date, eaten: mean(logged.map((d) => d.eaten!)), plan: mean(planned) })
  }
  return out
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export const monthName = (date: string) => MONTHS[parseDate(date).getMonth()]

/** "8 feb", with the year only when it is not this year's or next year's. */
export function shortDate(date: string, today: string): string {
  const d = parseDate(date)
  const far = d.getFullYear() - parseDate(today).getFullYear() > 1
  return `${d.getDate()} ${monthName(date)}${far ? ` ${d.getFullYear()}` : ''}`
}
