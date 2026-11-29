import { describe, expect, it } from 'vitest'
import { addDays, localDate, weekday } from './dates'

describe('dates', () => {
  it('keeps the local day just after midnight', () => {
    expect(localDate(new Date(2026, 10, 30, 0, 10))).toBe('2026-11-30')
  })
  it('adds days across month and year ends', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
  })
  it('counts Monday as 0', () => {
    expect(weekday('2026-11-30')).toBe(0)
    expect(weekday('2026-11-29')).toBe(6)
  })
})
