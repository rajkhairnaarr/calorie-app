import { expect, it } from 'vitest'
import { gaugeTicks, TICKS } from './gauge'

const count = (ticks: string[], t: string) => ticks.filter((x) => x === t).length

it('shows only the marker before anything is eaten', () => {
  const t = gaugeTicks([], 2000)
  expect(t[0]).toBe('marker')
  expect(count(t, 'empty')).toBe(TICKS - 1)
})

it('alternates meals and marks where eating has reached', () => {
  const t = gaugeTicks([500, 500], 2000)
  expect([count(t, 'meal'), count(t, 'meal2'), count(t, 'marker')]).toEqual([10, 11, 1])
})

it('fills exactly at the plan and turns amber above it', () => {
  expect(count(gaugeTicks([2000], 2000), 'meal')).toBe(TICKS)
  expect(count(gaugeTicks([1500, 600], 2000), 'over')).toBe(TICKS)
})
