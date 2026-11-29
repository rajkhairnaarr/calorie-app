import type { Tables } from '../lib/types'

export type TableName = keyof Tables
export type Data = { [K in TableName]: Tables[K][] }

export interface Store {
  loadAll(): Promise<Data>
  upsert<K extends TableName>(table: K, rows: Tables[K][]): Promise<void>
  remove(table: TableName, ids: string[]): Promise<void>
}

export const emptyData = (): Data => ({
  profiles: [], targets: [], log_entries: [], log_items: [], edit_events: [],
  weight_logs: [], parse_misses: [], foods: [], food_aliases: [],
})

export const merge = <T extends { id: string }>(rows: T[], next: T[]): T[] => {
  const ids = new Set(next.map((r) => r.id))
  return [...rows.filter((r) => !ids.has(r.id)), ...next]
}

const KEY = 'calorie-app:v1'

/** Local mode: used when no Supabase project is configured. */
export function localStore(storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): Store {
  const read = (): Data => {
    const raw = storage.getItem(KEY)
    // a corrupt value must surface as an error, never be overwritten with empty data
    return raw ? { ...emptyData(), ...JSON.parse(raw) } : emptyData()
  }
  const write = (d: Data) => storage.setItem(KEY, JSON.stringify(d))
  return {
    async loadAll() {
      return read()
    },
    async upsert(table, rows) {
      const d = read()
      write({ ...d, [table]: merge<{ id: string }>(d[table], rows) })
    },
    async remove(table, ids) {
      const d = read()
      write({ ...d, [table]: (d[table] as { id: string }[]).filter((r) => !ids.includes(r.id)) })
    },
  }
}
