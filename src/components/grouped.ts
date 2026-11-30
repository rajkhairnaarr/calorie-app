import type { LogItem } from '../lib/types'

/** Same food, same portion: one row with a count. Display only; every LogItem stays its own row underneath. */
export function grouped(items: LogItem[]) {
  const groups = new Map<string, LogItem[]>()
  for (const i of items) {
    const k = `${i.food_id ?? i.name}|${i.qty}|${i.unit}`
    groups.set(k, [...(groups.get(k) ?? []), i])
  }
  return [...groups.entries()]
}
