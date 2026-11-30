export type Tick = 'meal' | 'meal2' | 'marker' | 'over' | 'empty'
export const TICKS = 41

/** Colours for the half-circle budget: one run per eaten meal, then a marker, then what is left. */
export function gaugeTicks(mealKcal: number[], plan: number): Tick[] {
  const eaten = mealKcal.reduce((a, b) => a + b, 0)
  if (eaten > plan) return Array<Tick>(TICKS).fill('over')
  // end tick of each meal, from running totals so rounding never adds up past the whole
  let sum = 0
  const ends = mealKcal.map((k) => Math.round(((sum += k) / (plan || 1)) * TICKS))
  const at = ends.at(-1) ?? 0
  return Array.from({ length: TICKS }, (_, i) => {
    const meal = ends.findIndex((end) => i < end)
    if (meal >= 0) return meal % 2 ? 'meal2' : 'meal'
    return i === at ? 'marker' : 'empty'
  })
}
