import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { DataContext } from './context'
import { merge, type Data, type Store, type TableName } from './store'
import type { Tables } from '../lib/types'

export function DataProvider({ store, children }: { store: Store; children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')

  /** `unsaved` stays on screen: a reload must not hide that a save failed */
  const load = useCallback((unsaved = '') => {
    store.loadAll().then(
      (d) => { setData(d); setError(unsaved) },
      () => setError(unsaved || 'couldn’t load your data. check your connection and try again.'),
    )
  }, [store])
  useEffect(() => load(), [load])

  const api = useMemo(() => {
    const fail = () => {
      const message = 'couldn’t save that. check your connection and try again.'
      setError(message)
      load(message) // drop the optimistic change
    }
    return {
      put<K extends TableName>(table: K, rows: Tables[K][]) {
        setData((d) => d && { ...d, [table]: merge<{ id: string }>(d[table], rows) })
        return store.upsert(table, rows).catch(fail)
      },
      del(table: TableName, ids: string[]) {
        setData((d) => d && { ...d, [table]: (d[table] as { id: string }[]).filter((r) => !ids.includes(r.id)) })
        return store.remove(table, ids).catch(fail)
      },
    }
  }, [store, load])

  return (
    <>
      {error && (
        <div role="alert" className="fixed inset-x-2 top-2 z-50 mx-auto flex max-w-[414px] items-center gap-3 rounded-card bg-sheet px-4 py-3 text-small">
          <span className="flex-1">{error}</span>
          <button type="button" className="hit font-semibold" onClick={() => load()}>retry</button>
        </div>
      )}
      {data ? (
        <DataContext.Provider value={{ data, ...api }}>{children}</DataContext.Provider>
      ) : (
        <div aria-busy="true" aria-label="loading" className="mx-auto flex max-w-[430px] flex-col gap-3 p-2">
          <div className="h-[424px] rounded-art bg-track" />
          <div className="mx-3.5 h-3 rounded bg-track" />
          <div className="mx-3.5 h-3 w-2/3 rounded bg-track" />
        </div>
      )}
    </>
  )
}
