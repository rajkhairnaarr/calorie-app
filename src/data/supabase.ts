import type { SupabaseClient } from '@supabase/supabase-js'
import { emptyData, type Data, type Store, type TableName } from './store'

const PAGE = 1000 // PostgREST's default row cap

// one row per user and date: a second device with its own id must update that row, not collide
const ON_CONFLICT: Partial<Record<TableName, string>> = {
  targets: 'user_id,effective_from',
  weight_logs: 'user_id,local_date',
}

/** RLS limits every read and write to the signed-in user; user_id is filled in by the database. */
export function supabaseStore(client: SupabaseClient): Store {
  async function all(table: TableName) {
    const rows: unknown[] = []
    for (let from = 0; ; from += PAGE) {
      let query = client.from(table).select('*')
      // seeded foods ship with the app, so only fetch the user's own
      if (table === 'foods' || table === 'food_aliases') query = query.not('user_id', 'is', null)
      const { data, error } = await query.order('id').range(from, from + PAGE - 1)
      if (error) throw error
      rows.push(...data)
      if (data.length < PAGE) return rows
    }
  }

  return {
    async loadAll() {
      const names = Object.keys(emptyData()) as TableName[]
      const rows = await Promise.all(names.map(all))
      return Object.fromEntries(names.map((n, i) => [n, rows[i]])) as Data
    },
    async upsert(table, rows) {
      if (!rows.length) return
      const { error } = await client.from(table).upsert(rows, { defaultToNull: false, onConflict: ON_CONFLICT[table] })
      if (error) throw error
    },
    async remove(table, ids) {
      // ids go in the URL, so delete in chunks
      for (let i = 0; i < ids.length; i += 100) {
        const { error } = await client.from(table).delete().in('id', ids.slice(i, i + 100))
        if (error) throw error
      }
    },
  }
}
