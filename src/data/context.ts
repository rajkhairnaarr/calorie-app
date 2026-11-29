import { createContext, useContext } from 'react'
import type { Data, TableName } from './store'
import type { Tables } from '../lib/types'

export type DataApi = {
  data: Data
  put<K extends TableName>(table: K, rows: Tables[K][]): Promise<void>
  del(table: TableName, ids: string[]): Promise<void>
}

export const DataContext = createContext<DataApi | null>(null)

export function useData(): DataApi {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData outside DataProvider')
  return ctx
}
