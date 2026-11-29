import { describe, expect, it } from 'vitest'
import { words } from '../lib/corrections'
import { createMatcher, macrosFor } from '../lib/match'
import type { Food, FoodAlias } from '../lib/types'
import seed from './foods.json'

const { foods, aliases } = seed as unknown as { foods: Food[]; aliases: FoodAlias[] }

describe('seeded foods', () => {
  it('"roti" is 40 g and 112-120 kcal a serving', () => {
    const food = createMatcher(foods, aliases).match('roti').food!
    expect(food.default_g).toBe(40)
    expect(food.units.piece).toBe(40)
    const { kcal } = macrosFor(food, food.default_g)
    expect(kcal).toBeGreaterThanOrEqual(112)
    expect(kcal).toBeLessThanOrEqual(120)
  })

  it('has unique ids and aliases that point at real foods', () => {
    const ids = new Set(foods.map((f) => f.id))
    expect(ids.size).toBe(foods.length)
    expect(new Set(aliases.map((a) => a.id)).size).toBe(aliases.length)
    expect(aliases.filter((a) => !ids.has(a.food_id))).toEqual([])
  })

  it('never gives two foods the same name or alias, as the matcher reads them', () => {
    const rows = [...foods.map((f) => [f.name, f.id]), ...aliases.map((a) => [a.alias, a.food_id])]
    const owner = new Map<string, string>()
    const clashes = rows.filter(([text, id]) => {
      const k = words(text).join(' ')
      const before = owner.get(k)
      owner.set(k, id)
      return before !== undefined && before !== id
    })
    expect(clashes).toEqual([])
  })

  it('has plausible macros and portions', () => {
    const bad = foods.filter(
      (f) =>
        !(f.kcal >= 0 && f.kcal <= 900) ||
        ![f.protein, f.carbs, f.fat].every((v) => v >= 0 && v <= 100) ||
        f.protein + f.carbs + f.fat > 101 ||
        !(f.default_g > 0) ||
        !Object.values(f.units).every((g) => g > 0),
    )
    expect(bad).toEqual([])
  })
})
