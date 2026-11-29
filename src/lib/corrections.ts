// "300g not 400g", "make rice 300g", "skip chai", "it was brown rice", "half of that".
// A phrase is a correction only with a trigger, so "no sugar chai" and "half roti" stay foods.
// Run on the whole message before parseText splits it.
import { normalise, parseSegment, WEIGHT, type Amount } from './parser'
import type { LogItem } from './types'

export type Ref = { name?: string; old?: Amount }
export type Correction = { ref: Ref } & (
  | { kind: 'set'; value: Amount }
  | { kind: 'remove' }
  | { kind: 'swap'; to: string }
  | { kind: 'scale'; factor: number }
)

const PRONOUN = /^(?:it|that|this|them|those|the last one|last one|last|)$/

const nameRef = (s: string): Ref => {
  const name = s.replace(/^(?:the|my|that)\s+/, '').trim()
  return PRONOUN.test(name) ? {} : { name }
}

const amount = ({ qty, unit, grams }: Amount): Amount => ({ qty, unit, grams })

export function parseCorrection(text: string): Correction | null {
  const t = normalise(text)
    .replace(/[.!?]+$/, '')
    .replace(/^(?:(?:no|actually|sorry|oh)\s*,\s*|(?:actually|sorry|oh)\s+|no\s+(?=(?:make|skip|remove|delete|it\b|half|\d)))+/, '')
  let m: RegExpMatchArray | null

  if ((m = t.match(/^half (?:of (?:the )?|the )(.+)$/))) return { kind: 'scale', factor: 0.5, ref: nameRef(m[1]) }

  if ((m = t.match(/^(?:skip|remove|delete)(?: (.+))?$/))) return { kind: 'remove', ref: nameRef(m[1] ?? '') }

  if ((m = t.match(/^(?:make|change)\s+(.+)$/))) {
    const p = parseSegment(m[1].replace(/\s+to\s+/, ' ').replace(/^(?:(?:it|that|this)\s+)?(?:to\s+)?/, ''))
    return p.guessed ? null : { kind: 'set', value: amount(p), ref: nameRef(p.name) }
  }

  if ((m = t.match(/^(?:it|that|this) (?:was|is) (.+)$/))) {
    if (m[1] === 'half') return { kind: 'scale', factor: 0.5, ref: {} }
    const [now, before] = m[1].split(/\s*,?\s*\bnot\b\s*/)
    const p = parseSegment(now)
    const was = before ? parseSegment(before) : null
    const ref: Ref = was ? (was.guessed ? nameRef(was.name) : { old: amount(was) }) : {}
    if (!p.guessed && !p.name) return { kind: 'set', value: amount(p), ref }
    return { kind: 'swap', to: p.name, ref }
  }

  if ((m = t.match(/^(.+?)\s*,?\s*\bnot\b\s+(.+)$/))) {
    const now = parseSegment(m[1])
    const was = parseSegment(m[2])
    const ref: Ref = { ...nameRef(now.guessed ? was.name : now.name || was.name), ...(was.guessed ? {} : { old: amount(was) }) }
    return now.guessed ? { kind: 'swap', to: now.name, ref } : { kind: 'set', value: amount(now), ref }
  }

  return null
}

export const words = (s: string) => s.split(/[^a-z0-9]+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/s$/, '') : w))

/** every word of the reference appears in the item name */
export function sameName(ref: string, name: string): boolean {
  const have = words(name.toLowerCase())
  const want = words(ref)
  return want.length > 0 && want.every((w) => have.includes(w))
}

function sameAmount(old: Amount, item: LogItem): boolean {
  if (old.grams !== null) return item.grams === old.grams
  if (old.unit) return item.unit === old.unit && item.qty === old.qty
  return item.grams === old.qty || (!WEIGHT[item.unit] && item.qty === old.qty)
}

/**
 * Which logged items a correction means. `items` are the selected date's, newest first.
 * 0 = miss, 1 = apply, 2+ = ask with buttons. Exception: "half of that" scales the whole last entry.
 */
export function resolveTarget(c: Correction, items: LogItem[], matches: (ref: string, item: LogItem) => boolean = (ref, i) => sameName(ref, i.name)): LogItem[] {
  const { name, old } = c.ref
  if (name) {
    const hits = items.filter((i) => matches(name, i))
    if (hits.length < 2 || !old) return hits
    const narrowed = hits.filter((i) => sameAmount(old, i))
    return narrowed.length ? narrowed : hits
  }
  if (old) return items.filter((i) => sameAmount(old, i))
  if (c.kind === 'scale') return items.filter((i) => i.entry_id === items[0].entry_id)
  return items.slice(0, 1)
}
