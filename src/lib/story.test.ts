import { describe, expect, it } from 'vitest'
import { journey, kilos, milestones, rhythm } from './story'
import type { LogEntry, Meal } from './types'

const series = [72, 71.2, 70.6].map((trend, i) => ({ date: `2026-11-0${i + 1}`, scale: trend, trend }))
const entry = (day: number, meal: Meal, h: number, m = 0): LogEntry => ({
  id: `${day}${meal}`, local_date: `2026-11-${String(day).padStart(2, '0')}`, meal, raw_text: '', created_at: new Date(2026, 10, day, h, m).toISOString(),
})

describe('story', () => {
  it('measures the journey in both directions', () => {
    expect(journey(series, 'lose', 66)!.frac).toBeCloseTo(1.4 / 6)
    expect(journey(series, 'gain', 76)!.done).toBe(0)
    expect(journey(series, 'maintain', 72)).toBeNull()
    expect(kilos(series, 'lose')).toBe(1)
    expect(kilos(series, 'gain')).toBe(0)
  })

  it('lists reached milestones, then the next one', () => {
    expect(milestones(series, [], 'lose', 66).map((m) => [m.title, m.date])).toEqual([
      ['First weigh-in', '2026-11-01'], ['First kilo down', '2026-11-03'], ['Next: 70 kg', null],
    ])
    expect(milestones([], [], 'lose', 66)).toEqual([])
  })

  it('picks the meal eaten at the most regular time', () => {
    const entries = [1, 2, 3, 4, 5].flatMap((d) => [entry(d, 'lunch', 13, d), entry(d, 'dinner', 19 + (d % 3))])
    expect(rhythm(entries, '2026-11-10').steadiest!.meal).toBe('lunch')
    expect(rhythm(entries.slice(0, 4), '2026-11-10').steadiest).toBeNull()
  })
})
