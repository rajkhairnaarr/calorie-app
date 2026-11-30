import { expect, it } from 'vitest'
import type { LogItem } from '../lib/types'
import { grouped } from './grouped'

const row = (id: string, food_id: string | null, name: string, qty: number, unit = 'slice') =>
  ({ id, food_id, name, qty, unit }) as LogItem

it('folds the same food and portion into one group, keeps the rest apart', () => {
  const groups = grouped([
    row('a', 'bread', 'white bread', 1),
    row('b', 'bread', 'white bread', 1),
    row('c', 'bread', 'white bread', 2),
    row('d', null, 'mystery cake', 1),
    row('e', null, 'odd soup', 1),
  ])
  expect(groups.map(([, g]) => g.map((i) => i.id))).toEqual([['a', 'b'], ['c'], ['d'], ['e']])
})
