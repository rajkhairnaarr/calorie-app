import { describe, expect, it } from 'vitest'
import { parseCorrection, resolveTarget } from './corrections'
import type { LogItem } from './types'

const g = (n: number) => ({ qty: n, unit: 'g', grams: n })
const count = (n: number) => ({ qty: n, unit: '', grams: null })

describe('parseCorrection', () => {
  it.each([
    ['300g not 400g', { kind: 'set', value: g(300), ref: { old: g(400) } }],
    ['no, 150g not 200g', { kind: 'set', value: g(150), ref: { old: g(200) } }],
    ['no 150g not 200g', { kind: 'set', value: g(150), ref: { old: g(200) } }],
    ['rice 300g not 400g', { kind: 'set', value: g(300), ref: { name: 'rice', old: g(400) } }],
    ['2 not 3', { kind: 'set', value: count(2), ref: { old: count(3) } }],
    ['make rice 300g', { kind: 'set', value: g(300), ref: { name: 'rice' } }],
    ['make the rice 200g', { kind: 'set', value: g(200), ref: { name: 'rice' } }],
    ['change rice to 200g', { kind: 'set', value: g(200), ref: { name: 'rice' } }],
    ['make it 3', { kind: 'set', value: count(3), ref: {} }],
    ['skip chai', { kind: 'remove', ref: { name: 'chai' } }],
    ['remove the chai', { kind: 'remove', ref: { name: 'chai' } }],
    ['delete that', { kind: 'remove', ref: {} }],
    ['it was brown rice', { kind: 'swap', to: 'brown rice', ref: {} }],
    ['no, it was brown rice', { kind: 'swap', to: 'brown rice', ref: {} }],
    ['it was brown rice not white rice', { kind: 'swap', to: 'brown rice', ref: { name: 'white rice' } }],
    ['brown rice not white rice', { kind: 'swap', to: 'brown rice', ref: { name: 'white rice' } }],
    ['it was 2', { kind: 'set', value: count(2), ref: {} }],
    ['half of that', { kind: 'scale', factor: 0.5, ref: {} }],
    ['half of the dal', { kind: 'scale', factor: 0.5, ref: { name: 'dal' } }],
    ['half the rice', { kind: 'scale', factor: 0.5, ref: { name: 'rice' } }],
  ])('%s', (text, expected) => {
    expect(parseCorrection(text)).toEqual(expected)
  })

  it.each(['no sugar chai', 'half roti', 'half katori dal', 'half a banana', '2 roti and dal', 'roti', 'skim milk', 'make some chai', ''])(
    '%j is a food, not a correction',
    (text) => {
      expect(parseCorrection(text)).toBeNull()
    },
  )
})

describe('resolveTarget', () => {
  const item = (id: string, name: string, entry_id: string, qty: number, unit: string, grams: number): LogItem => ({
    id, name, entry_id, qty, unit, grams, food_id: null, kcal: 0, protein: 0, carbs: 0, fat: 0,
    source: 'parsed', guessed: false, position: 0,
  })
  // newest first
  const items = [
    item('chai', 'chai', 'e2', 1, 'cup', 150),
    item('paneer', 'paneer', 'e2', 400, 'g', 400),
    item('rice', 'rice, cooked', 'e1', 400, 'g', 400),
    item('roti', 'roti', 'e1', 3, '', 120),
  ]
  const ids = (text: string, list = items) => resolveTarget(parseCorrection(text)!, list).map((i) => i.id)

  it.each([
    ['make rice 300g', ['rice']],
    ['skip rotis', ['roti']],
    ['2 not 3', ['roti']],
    ['300g not 400g', ['paneer', 'rice']], // ambiguous: ask
    ['rice 300g not 400g', ['rice']],
    ['dal 300g not 400g', []], // a named miss never falls through to another food
    ['make it 200g', ['chai']],
    ['half of that', ['chai', 'paneer']],
    ['remove the dosa', []],
  ])('%s', (text, expected) => {
    expect(ids(text)).toEqual(expected)
  })

  it('finds nothing on an empty day', () => {
    expect(ids('half of that', [])).toEqual([])
    expect(ids('make it 2', [])).toEqual([])
  })
})
