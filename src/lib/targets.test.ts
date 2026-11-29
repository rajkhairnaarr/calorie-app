import { describe, expect, it } from 'vitest'
import { computeTargets, energy, goalEta, planFor } from './targets'

// Hand calculation: man, 30, 175 cm, 80 kg, moderately active, lose 0.5 kg/week.
//   BMR  = 10×80 + 6.25×175 − 5×30 + 5 = 1748.75
//   TDEE = 1748.75 × 1.55 = 2710.56
//   deficit = 0.5×7700/7 = 550 (25% cap is 677.6) → 2160.56 → 2160
//   protein 1.6×80 = 128; fat 25%×2160/9 = 60; carbs (2160−512−540)/4 = 277
const man = {
  sex: 'male', age: 30, height_cm: 175, weight_kg: 80, goal_weight_kg: 72, goal: 'lose', speed: 0.5,
  activity: 1.55, protein_per_kg: 1.6, pattern: 'steady', high_days: [0, 3, 5],
} as const
const make = (o: object) => ({ ...man, high_days: [0, 3, 5], ...o }) as Parameters<typeof computeTargets>[0]

describe('targets', () => {
  it('matches the worked example', () => {
    const e = energy(make({}))
    expect(e.bmr).toBeCloseTo(1748.75)
    expect(e.tdee).toBeCloseTo(2710.56, 1)
    expect(computeTargets(make({})).steady).toEqual({ kcal: 2160, protein: 128, fat: 60, carbs: 277 })
  })

  // d = round10(0.11×2160) = 240 → high 2400, low 2160 − 240×3/4 = 1980
  // base fat 60 → high 54, low 69; carbs (2400−512−486)/4 = 350.5 → 351, (1980−512−621)/4 = 211.75 → 212
  it('cycles carbs and keeps the weekly average', () => {
    const t = computeTargets(make({ pattern: 'cycling' }))
    expect(t.high).toEqual({ kcal: 2400, protein: 128, fat: 54, carbs: 351 })
    expect(t.low).toEqual({ kcal: 1980, protein: 128, fat: 69, carbs: 212 })
    expect((3 * t.high.kcal + 4 * t.low.kcal) / 7).toBe(2160)
  })

  // woman, 25, 155 cm, 48 kg, sitting: BMR 1162.75, TDEE 1395.3
  // rate capped at 0.48, deficit capped at 348.8 → 1046 → floor 1200
  it('applies rate cap, deficit cap and floor', () => {
    const p = make({ sex: 'female', age: 25, height_cm: 155, weight_kg: 48, activity: 1.2 })
    expect(computeTargets(p).steady).toEqual({ kcal: 1200, protein: 77, fat: 33, carbs: 149 })
    expect(energy(p).actualRate).toBeCloseTo(0.178, 2)
  })

  it('caps protein at 35% of calories for heavy users on a low target', () => {
    const p = make({ sex: 'female', age: 50, height_cm: 150, weight_kg: 120, activity: 1.2, speed: 1, protein_per_kg: 2 })
    const s = computeTargets(p).steady
    expect(s).toEqual({ kcal: 1550, protein: 135, fat: 72, carbs: 91 })
  })

  it('adds a surplus when gaining and nothing when maintaining', () => {
    expect(energy(make({ goal: 'gain', speed: 0.25 })).target).toBe(2990)
    expect(energy(make({ goal: 'maintain' })).target).toBe(2710)
  })

  it('never lets a low day go under the floor, and ignores 0 or 5+ high days', () => {
    const small = make({ sex: 'female', age: 25, height_cm: 155, weight_kg: 48, activity: 1.2, pattern: 'cycling' })
    expect(computeTargets(small).low.kcal).toBe(1200)
    expect(computeTargets(small).high.kcal).toBe(1200)
    for (const high_days of [[], [0, 1, 2, 3, 4, 5, 6]]) {
      const t = computeTargets(make({ pattern: 'cycling', high_days }))
      expect(t.high).toEqual(t.steady)
    }
  })

  it('uses the plan version that was in force on each date', () => {
    const t = computeTargets(make({ pattern: 'cycling' }))
    const row = { id: 'a', effective_from: '2026-11-01', pattern: 'cycling' as const, high_days: [0], ...t }
    const later = { ...row, id: 'b', effective_from: '2026-11-20', pattern: 'steady' as const }
    expect(planFor([later, row], '2026-11-16')?.type).toBe('high') // a Monday
    expect(planFor([later, row], '2026-11-17')?.type).toBe('low')
    expect(planFor([later, row], '2026-11-23')?.type).toBe('steady')
    expect(planFor([row], '2026-10-01')?.row.id).toBe('a')
  })

  it('names the goal month, or nothing when moving the wrong way', () => {
    // 4 kg ÷ 0.45 = 8.9 weeks = 62 days after 30 November = 31 January
    expect(goalEta(78, 74, 0.45, '2026-11-30')).toBe('late january')
    expect(goalEta(78, 74, -0.2, '2026-11-30')).toBeNull()
  })
})
