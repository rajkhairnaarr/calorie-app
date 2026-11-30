import { describe, expect, it } from 'vitest'
import { parseCorrection } from './corrections'
import { amountLabel, buildItem, correct, mealFor, recentFor, withAmount, withFood } from './logging'
import { parseSegment } from './parser'
import type { Food, LogEntry } from './types'

const food = (id: string, kcal: number, units: Record<string, number>, default_g: number): Food =>
  ({ id, name: id, kcal, protein: 10, carbs: 20, fat: 5, default_g, units, source: 'estimate' })
const roti = food('roti', 300, { roti: 40 }, 40)
const rice = food('rice', 130, { katori: 150 }, 150)
const make = (text: string, f: Food | null = roti) => buildItem(parseSegment(text), f, false, 'e', 0)

describe('logging', () => {
  it('picks the meal by time of day', () => {
    expect([[10, 59], [11, 0], [16, 0], [18, 30]].map(([h, m]) => mealFor(new Date(2026, 10, 30, h, m)))).toEqual(['breakfast', 'lunch', 'snack', 'dinner'])
  })

  it('builds a row with grams and macros from the food', () => {
    expect(make('2 roti')).toMatchObject({ qty: 2, grams: 80, kcal: 240, guessed: false })
  })

  it('keeps an unmatched phrase as a zero row', () => {
    expect(make('2 zzz', null)).toMatchObject({ name: 'zzz', food_id: null, kcal: 0, guessed: true })
  })

  it('changes the amount by count, by grams, and by a big bare number', () => {
    expect(withAmount(make('2 roti'), roti, { qty: 3, unit: '' })).toMatchObject({ qty: 3, grams: 120, kcal: 360, source: 'edited' })
    expect(withAmount(make('2 roti'), roti, { qty: 100, unit: 'g' })).toMatchObject({ grams: 100, kcal: 300 })
    expect(correct(parseCorrection('make it 150')!, [make('2 roti')], () => roti)[0]).toMatchObject({ unit: 'g', grams: 150 })
    expect(withAmount(make('100g roti'), roti, { qty: 0, unit: 'katori' })).toMatchObject({ grams: 0, kcal: 0 })
  })

  it('scales a row whose food is gone', () => {
    expect(withAmount(make('100g roti'), undefined, { qty: 50, unit: 'g' })).toMatchObject({ grams: 50, kcal: 150 })
  })

  it('keeps typed grams when the food is swapped', () => {
    expect(withFood(make('200g roti'), rice)).toMatchObject({ name: 'rice', grams: 200, kcal: 260 })
  })

  it('applies corrections', () => {
    const two = make('2 roti')
    const of = () => roti
    expect(correct(parseCorrection('skip roti')!, [two], of)).toEqual([])
    expect(correct(parseCorrection('half of that')!, [two], of)[0]).toMatchObject({ qty: 1, grams: 40 })
    expect(correct(parseCorrection('make it 3')!, [two], of)[0]).toMatchObject({ qty: 3, grams: 120 })
    expect(correct(parseCorrection('it was rice')!, [two], of, rice)[0].food_id).toBe('rice')
  })

  it('keeps a count of 20 or more as a count', () => {
    const almond = food('almond', 600, { piece: 1.2 }, 15)
    const row = make('25 almond', almond)
    expect(withAmount(row, almond, row)).toMatchObject({ unit: '', grams: 30 })
    expect(correct(parseCorrection('half of that')!, [make('50 almond', almond)], () => almond)[0]).toMatchObject({ qty: 25, unit: '', grams: 30 })
    expect(correct(parseCorrection('make it 30')!, [row], () => almond)[0]).toMatchObject({ qty: 30, unit: '', grams: 36 })
  })

  it('labels amounts', () => {
    expect(amountLabel(make('150g roti'))).toBe('150 g')
    expect(amountLabel(make('2 roti'))).toBe('× 2 · 80 g')
  })

  it('offers the most frequent foods for a meal over 14 days', () => {
    const entry = (id: string, local_date: string): LogEntry => ({ id, local_date, meal: 'lunch', raw_text: '', created_at: `${local_date}T13:00` })
    const entries = [entry('a', '2026-11-29'), entry('b', '2026-11-28'), entry('old', '2026-11-01')]
    const row = (entry_id: string, f: Food) => ({ ...make('roti', f), entry_id })
    const items = [row('a', roti), row('b', roti), row('b', rice), row('old', rice), row('old', rice)]
    expect(recentFor('lunch', '2026-11-30', entries, items).map((i) => i.food_id)).toEqual(['roti', 'rice'])
    expect(recentFor('dinner', '2026-11-30', entries, items)).toEqual([])
  })
})
