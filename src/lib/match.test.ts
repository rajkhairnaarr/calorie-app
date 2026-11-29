import { describe, expect, it } from 'vitest'
import { createMatcher, macrosFor, portion } from './match'
import { parseSegment } from './parser'
import type { Food } from './types'

const food = (id: string, name: string, units: Record<string, number> = {}, default_g = 100): Food =>
  ({ id, name, kcal: 290, protein: 9, carbs: 50, fat: 6, default_g, units, source: 'estimate' })
const roti = food('roti', 'roti', { piece: 40 }, 40)
const ghee = food('ghee', 'ghee', {}, 5)
const almond = food('almond', 'almonds', { piece: 1.2 }, 12)
const brown = food('brown', 'brown rice', { katori: 150 }, 150)
const m = createMatcher([roti, ghee, almond, brown], [{ id: 'a', food_id: 'roti', alias: 'chapati' }])

describe('matching', () => {
  it('matches names, aliases and plurals exactly', () => {
    for (const name of ['roti', 'rotis', 'chapati']) expect(m.match(name)).toMatchObject({ food: roti, guessed: false })
  })
  it('marks fuzzy and partial matches as guessed', () => {
    for (const name of ['rotti', 'roti with ghee', 'ghee roti']) expect(m.match(name)).toMatchObject({ food: roti, guessed: true })
  })
  it('offers candidates instead of guessing half a name', () => {
    expect(m.match('rice')).toMatchObject({ food: null, candidates: [brown] })
    expect(m.match('zzz')).toMatchObject({ food: null, candidates: [] })
  })
  it('resolves corrections by name or alias only', () => {
    const item = { name: 'roti', food_id: 'roti' }
    expect(m.matches('chapati', item)).toBe(true)
    expect(m.matches('rotti', item)).toBe(false)
  })
  it('turns a typed amount into grams', () => {
    const of = (text: string, f: Food) => portion(f, parseSegment(text))
    expect(of('2 roti', roti)).toMatchObject({ grams: 80, guessed: false })
    expect(of('almonds', almond)).toMatchObject({ grams: 12, guessed: true })
    expect(of('150 brown rice', brown)).toMatchObject({ unit: 'g', grams: 150 })
    expect(of('10 almonds', almond)).toMatchObject({ grams: 12, guessed: false })
    expect(of('2 katori brown rice', brown)).toMatchObject({ grams: 300, guessed: false })
    expect(of('1 bowl roti', roti)).toMatchObject({ grams: 200, guessed: true })
    expect(of('150g roti', roti)).toMatchObject({ grams: 150, guessed: false })
    expect(macrosFor(roti, 40)).toEqual({ kcal: 116, protein: 3.6, carbs: 20, fat: 2.4 })
  })
})
