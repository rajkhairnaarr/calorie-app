import { expect, it } from 'vitest'
import config from '../../tailwind.config'
import { cn } from './utils'

it('keeps every font-size token next to a text colour', () => {
  for (const size of Object.keys(config.theme.extend.fontSize)) {
    expect(cn(`text-${size}`, 'text-ink')).toBe(`text-${size} text-ink`)
  }
})
