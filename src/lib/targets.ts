import { addDays, parseDate, weekday } from './dates'
import type { DayType, Macros, Profile, TargetRow } from './types'

export const ACTIVITY = [
  { factor: 1.2, label: 'mostly sitting' },
  { factor: 1.375, label: 'lightly active' },
  { factor: 1.55, label: 'moderately active' },
  { factor: 1.725, label: 'very active' },
  { factor: 1.9, label: 'physical job + training' },
]
export const PROTEIN_OPTIONS = [1.4, 1.6, 1.8, 2.0]
export const SPEED_OPTIONS = [0.25, 0.45, 0.7]
export const DEFAULT_HIGH_DAYS = [0, 3, 5]

type Inputs = Omit<Profile, 'id' | 'name'>

const KCAL_PER_KG = 7700
const floorFor = (sex: Inputs['sex']) => (sex === 'male' ? 1500 : 1200)
const round10 = (n: number) => Math.round(n / 10) * 10

export function energy(p: Inputs) {
  const bmr = 10 * p.weight_kg + 6.25 * p.height_cm - 5 * p.age + (p.sex === 'male' ? 5 : -161)
  const tdee = bmr * p.activity
  const rate = p.goal === 'maintain' ? 0 : Math.min(p.speed, 0.01 * p.weight_kg)
  let adj = (rate * KCAL_PER_KG) / 7
  if (p.goal === 'lose') adj = Math.min(adj, 0.25 * tdee)
  const target = Math.max(round10(p.goal === 'lose' ? tdee - adj : tdee + adj), floorFor(p.sex))
  /** kg per week the final target really gives: positive = losing */
  const actualRate = p.goal === 'maintain' ? 0 : ((tdee - target) * 7) / KCAL_PER_KG
  return { bmr, tdee, target, actualRate }
}

const withCarbs = (kcal: number, protein: number, fat: number): Macros => ({
  kcal, protein, fat, carbs: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)),
})

export function computeTargets(p: Inputs) {
  const { target } = energy(p)
  // capped at 35% of calories so macros never add up past the target
  const protein = Math.min(Math.round(p.protein_per_kg * p.weight_kg), Math.floor((0.35 * target) / 4))
  const minFat = 0.6 * p.weight_kg
  const baseFat = Math.max((0.25 * target) / 9, minFat)
  const steady = withCarbs(target, protein, Math.round(baseFat))

  const h = p.high_days.length
  if (p.pattern !== 'cycling' || h < 1 || h > 4) return { steady, high: steady, low: steady }

  const room = Math.floor(((target - floorFor(p.sex)) * (7 - h)) / h / 10) * 10
  const d = Math.max(0, Math.min(round10(0.11 * target), room))
  const high = withCarbs(target + d, protein, Math.round(Math.max(0.9 * baseFat, minFat)))
  const low = withCarbs(Math.round(target - (d * h) / (7 - h)), protein, Math.round(1.15 * baseFat))
  return { steady, high, low }
}

/** The plan in force on a date: the newest version on or before it. */
export function planFor(rows: TargetRow[], date: string): { type: DayType; macros: Macros; row: TargetRow } | null {
  const sorted = [...rows].sort((a, b) => a.effective_from.localeCompare(b.effective_from))
  const row = sorted.filter((r) => r.effective_from <= date).pop() ?? sorted[0]
  if (!row) return null
  const cycling = row.pattern === 'cycling' && row.high.kcal !== row.low.kcal
  const type: DayType = !cycling ? 'steady' : row.high_days.includes(weekday(date)) ? 'high' : 'low'
  return { type, macros: row[type], row }
}

export const DAY_LABEL: Record<DayType, string> = { steady: 'steady day', high: 'high-carb day', low: 'low-carb day' }

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

/** "early february", or null when the target will not move weight towards the goal. */
export function goalEta(weight: number, goalWeight: number, actualRate: number, today: string): string | null {
  const toLose = weight - goalWeight
  if (Math.abs(actualRate) < 0.01 || Math.sign(toLose) !== Math.sign(actualRate)) return null
  const d = parseDate(addDays(today, Math.round((toLose / actualRate) * 7)))
  const part = d.getDate() <= 10 ? 'early' : d.getDate() <= 20 ? 'mid' : 'late'
  const year = d.getFullYear() - parseDate(today).getFullYear() > 1 ? ` ${d.getFullYear()}` : ''
  return `${part} ${MONTHS[d.getMonth()]}${year}`
}
