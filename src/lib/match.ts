// Typed name -> food: exact name or alias, then fuzzy (marked guessed), then close candidates.
import MiniSearch from 'minisearch'
import { sameName, words } from './corrections'
import { WEIGHT, type Amount } from './parser'
import type { Food, FoodAlias, LogItem, Macros } from './types'

export type Match = { food: Food | null; guessed: boolean; candidates: Food[] }

const key = (s: string) => words(s.toLowerCase()).join(' ')
const tokenize = (s: string) => words(s.toLowerCase())
const fuzzy = (term: string) => (term.length > 3 ? 0.25 : false)

export function createMatcher(foods: Food[], aliases: FoodAlias[]) {
  const byId = new Map(foods.map((f) => [f.id, f]))
  const docs = [...foods.map((f) => ({ food_id: f.id, text: f.name })), ...aliases.map((a) => ({ food_id: a.food_id, text: a.alias }))]
    .filter((d) => byId.has(d.food_id))
    .map((d, id) => ({ ...d, id }))
  // later rows win, so the user's own foods override seeded ones
  const exact = new Map(docs.map((d) => [key(d.text), byId.get(d.food_id)!]))
  const index = new MiniSearch<(typeof docs)[number]>({ fields: ['text'], tokenize })
  index.addAll(docs)

  const unique = (ids: number[], limit: number) => [...new Set(ids.map((id) => byId.get(docs[id].food_id)!))].slice(0, limit)

  const search = (query: string, limit = 8) => unique(index.search(query, { fuzzy, prefix: true }).map((h) => h.id as number), limit)

  function match(name: string): Match {
    const hit = exact.get(key(name))
    if (hit) return { food: hit, guessed: false, candidates: [] }
    const hits = index.search(name, { fuzzy })
    const candidates = unique(hits.map((h) => h.id as number), 4)
    // "roti with ghee" is a roti; in "ghee roti" the last word is the food
    const head = tokenize(name.split(/\bwith\b/)[0])
    const best = hits
      .map((h) => {
        const doc = docs[h.id as number]
        const covered = tokenize(doc.text).every((t) => h.terms.includes(t))
        const at = Math.max(-1, ...h.queryTerms.map((t) => head.lastIndexOf(t)))
        return { doc, covered, at, size: tokenize(doc.text).length, score: h.score }
      })
      .filter((h) => h.covered && h.at >= 0)
      .sort((a, b) => b.size - a.size || b.at - a.at || b.score - a.score)[0]
    return best ? { food: byId.get(best.doc.food_id)!, guessed: true, candidates } : { food: null, guessed: true, candidates }
  }

  /** Does a correction's wording mean this row? Never fuzzy: a near miss would edit the wrong row. */
  const matches = (ref: string, item: { name: string; food_id: LogItem['food_id'] }) =>
    sameName(ref, item.name) || (item.food_id !== null && exact.get(key(ref))?.id === item.food_id)

  return { match, search, matches }
}

/** grams for a unit the food does not define */
const TYPICAL: Record<string, number> = {
  katori: 150, bowl: 200, cup: 200, plate: 250, glass: 250, slice: 30,
  tbsp: 15, tsp: 5, spoon: 10, scoop: 30, handful: 30,
}

export function portion(food: Food, p: Amount & { guessed: boolean }) {
  const { qty } = p
  // "150 paneer" is grams, as in a correction; nobody eats 150 servings
  const unit = !p.unit && !p.guessed && qty >= 20 && !food.units.piece ? 'g' : p.unit
  // a typed count of a countable food is pieces: "10 almonds" is not ten servings
  const each = unit ? food.units[unit] : (!p.guessed && food.units.piece) || food.default_g
  const grams = p.grams ?? (WEIGHT[unit] ? qty * WEIGHT[unit] : qty * (each ?? TYPICAL[unit] ?? food.default_g))
  const assumed = p.grams === null && !WEIGHT[unit] && each === undefined
  return { qty, unit, grams: Math.round(grams), guessed: p.guessed || assumed }
}

const tenth = (n: number) => Math.round(n * 10) / 10

export function macrosFor(food: Food, grams: number): Macros {
  const k = grams / 100
  return { kcal: Math.round(food.kcal * k), protein: tenth(food.protein * k), carbs: tenth(food.carbs * k), fat: tenth(food.fat * k) }
}

/** the food list is big, so it loads after the screen */
export async function loadSeed(): Promise<{ foods: Food[]; aliases: FoodAlias[] }> {
  return (await import('../data/foods.json')).default as unknown as { foods: Food[]; aliases: FoodAlias[] }
}
