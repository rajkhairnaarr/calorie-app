import { describe, expect, it } from 'vitest'
import { localStore } from './store'

const memory = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('localStore', () => {
  it('upserts by id and removes', async () => {
    const s = localStore(memory())
    await s.upsert('weight_logs', [{ id: 'a', local_date: '2026-11-30', kg: 80 }])
    await s.upsert('weight_logs', [{ id: 'a', local_date: '2026-11-30', kg: 79 }])
    expect((await s.loadAll()).weight_logs).toEqual([{ id: 'a', local_date: '2026-11-30', kg: 79 }])
    await s.remove('weight_logs', ['a'])
    expect((await s.loadAll()).weight_logs).toEqual([])
  })
  it('refuses to overwrite data it cannot read', async () => {
    const storage = memory()
    storage.setItem('calorie-app:v1', '{broken')
    await expect(localStore(storage).upsert('weight_logs', [])).rejects.toThrow()
    expect(storage.getItem('calorie-app:v1')).toBe('{broken')
  })
})
