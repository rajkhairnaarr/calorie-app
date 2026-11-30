import { useData } from '../data/context'
import type { Profile } from './types'
import { computeTargets } from './targets'
import { localDate } from './dates'

/** Saves the profile with today's target version, and a first weigh-in. */
export function useSavePlan() {
  const { data, put } = useData()
  return async (p: Profile) => {
    const today = localDate()
    const profile: Profile = { ...p, name: p.name.trim(), goal_weight_kg: p.goal === 'maintain' ? p.weight_kg : p.goal_weight_kg }
    const sameDay = data.targets.find((r) => r.effective_from === today)
    // both rows land in state at once, so a second tap reuses today's target id
    await Promise.all([
      put('profiles', [profile]),
      put('targets', [{ id: sameDay?.id ?? crypto.randomUUID(), effective_from: today, pattern: profile.pattern, high_days: profile.high_days, ...computeTargets(profile) }]),
    ])
    if (!data.weight_logs.length) await put('weight_logs', [{ id: crypto.randomUUID(), local_date: today, kg: profile.weight_kg }])
  }
}
