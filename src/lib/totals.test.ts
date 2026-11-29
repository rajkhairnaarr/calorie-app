import { expect, it } from 'vitest'
import { dayTotals } from './totals'
import type { LogEntry, LogItem } from './types'

it('adds items by their entry’s local date and ignores orphans', () => {
  const entries = [{ id: 'a', local_date: '2026-11-30' }, { id: 'b', local_date: '2026-11-30' }] as LogEntry[]
  const items = ['a', 'b', 'gone'].map((entry_id) => ({ entry_id, kcal: 100, protein: 5, carbs: 10, fat: 2 })) as LogItem[]
  expect([...dayTotals(entries, items)]).toEqual([['2026-11-30', { kcal: 200, protein: 10, carbs: 20, fat: 4 }]])
})
