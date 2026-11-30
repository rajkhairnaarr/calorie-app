import { useData } from '../data/context'
import type { LogEntry, LogItem, Meal } from './types'

/** Writes one entry with its items and returns the undo for it. */
export function useLogger() {
  const { put, del } = useData()
  return async (local_date: string, meal: Meal, raw_text: string, build: (entry_id: string) => LogItem[]) => {
    // back-dated logs keep the clock time but sit on the chosen date
    const entry: LogEntry = { id: crypto.randomUUID(), local_date, meal, raw_text, created_at: new Date().toISOString() }
    const items = build(entry.id)
    await put('log_entries', [entry])
    await put('log_items', items)
    return {
      entry,
      items,
      undo: () => void del('log_items', items.map((i) => i.id)).then(() => del('log_entries', [entry.id])),
    }
  }
}
