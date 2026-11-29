import { describe, expect, it } from 'vitest'
import { addDays } from './dates'
import { bandHalf, calorieBars, dailyTrend, forecast, shortDate, waterLine, weeklyRate, type TrendDay } from './trend'

const log = (local_date: string, kg: number) => ({ id: local_date + kg, local_date, kg })

describe('dailyTrend', () => {
  it('smooths by 0.1 and carries the trend over missing days', () => {
    const s = dailyTrend([log('2026-10-31', 81), log('2026-10-29', 80)], '2026-11-01')
    expect(s.map((d) => d.date)).toEqual(['2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01'])
    expect(s.map((d) => d.scale)).toEqual([80, null, 81, null])
    expect(s.map((d) => +d.trend.toFixed(3))).toEqual([80, 80, 80.1, 80.1])
  })
  it('is empty without weigh-ins and ignores future dates', () => {
    expect(dailyTrend([], '2026-11-30')).toEqual([])
    expect(dailyTrend([log('2026-12-01', 80)], '2026-11-30')).toEqual([])
  })
})

describe('weeklyRate', () => {
  const series = (n: number): TrendDay[] =>
    Array.from({ length: n }, (_, i) => ({ date: addDays('2026-11-01', i), scale: null, trend: 80 - i * 0.05 }))
  it('is half the drop over 14 days, positive when losing', () => expect(weeklyRate(series(20))).toBeCloseTo(0.35))
  it('needs 15 days', () => expect(weeklyRate(series(14))).toBeNull())
})

describe('forecast', () => {
  const base = { trend: 78, rate: 0.5, goalWeight: 74, goal: 'lose' as const, weighIns: 10, today: '2026-11-30' }
  it('gives the goal date with 22% either side', () => {
    expect(forecast(base)).toEqual({ days: 56, date: '2027-01-25', early: '2027-01-13', late: '2027-02-06' })
  })
  it('works for gaining', () => expect(forecast({ ...base, goal: 'gain', goalWeight: 80, rate: -0.25 })?.days).toBe(56))
  it('is hidden when it would mislead', () => {
    expect(forecast({ ...base, weighIns: 9 })).toBeNull()
    expect(forecast({ ...base, rate: -0.2 })).toBeNull()
    expect(forecast({ ...base, rate: 0 })).toBeNull()
    expect(forecast({ ...base, rate: null })).toBeNull()
    expect(forecast({ ...base, goal: 'maintain' })).toBeNull()
    expect(forecast({ ...base, trend: 73 })).toBeNull()
  })
  it('widens the band over time', () => expect(bandHalf(10)).toBeCloseTo(0.32))
})

describe('waterLine', () => {
  it('only speaks past 0.5 kg', () => {
    expect(waterLine(78.5, 78, 'high')).toBeNull()
    expect(waterLine(null, 78, 'high')).toBeNull()
  })
  it('blames carbs only for a heavier reading after a high day', () => {
    expect(waterLine(78.7, 78, 'high')).toBe('carbs')
    expect(waterLine(78.7, 78, 'low')).toBe('swing')
    expect(waterLine(77.2, 78, 'high')).toBe('swing')
  })
})

describe('calorieBars', () => {
  const days = [
    { date: 'a', eaten: 1000, plan: 1700 },
    { date: 'b', eaten: null, plan: 2050 },
    { date: 'c', eaten: 2000, plan: 2100 },
    { date: 'd', eaten: null, plan: 1700 },
  ]
  it('averages logged days, counting back from the newest', () => {
    expect(calorieBars(days, 3)).toEqual([
      { date: 'a', eaten: 1000, plan: 1700 },
      { date: 'b', eaten: 2000, plan: 2100 },
    ])
  })
  it('keeps the plan on an unlogged day', () => expect(calorieBars(days, 1)[1]).toEqual({ date: 'b', eaten: null, plan: 2050 }))
})

it('formats short dates', () => {
  expect(shortDate('2027-02-08', '2026-11-30')).toBe('8 feb')
  expect(shortDate('2028-02-08', '2026-11-30')).toBe('8 feb 2028')
})
