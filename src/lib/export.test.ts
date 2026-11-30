import { expect, it } from 'vitest'
import { emptyData } from '../data/store'
import { mealsCsv, weightsCsv } from './export'

it('joins items to entries, quotes, and defuses formulas', () => {
  const data = emptyData()
  data.log_entries = [{ id: 'e', local_date: '2026-11-30', meal: 'lunch', raw_text: '', created_at: '2026-11-30T08:00:00Z' }]
  const base = { entry_id: 'e', food_id: null, qty: 1, unit: 'katori', grams: 150, kcal: 150, protein: 9, carbs: 18, fat: 5, source: 'manual' as const, guessed: false }
  data.log_items = [
    { ...base, id: 'a', name: '=SUM(A1)', position: 1 },
    { ...base, id: 'b', name: 'dal, "tadka"', position: 0 },
  ]
  expect(mealsCsv(data).split('\r\n').slice(1)).toEqual([
    '2026-11-30,lunch,"dal, ""tadka""",1,katori,150,150,9,18,5',
    "2026-11-30,lunch,'=SUM(A1),1,katori,150,150,9,18,5",
  ])
})

it('lists weigh-ins oldest first', () => {
  const data = emptyData()
  data.weight_logs = [{ id: '2', local_date: '2026-11-30', kg: 70 }, { id: '1', local_date: '2026-11-29', kg: 70.4 }]
  expect(weightsCsv(data)).toBe('date,kg\r\n2026-11-29,70.4\r\n2026-11-30,70')
})
