// Rules only. Knows nothing about foods: count and local units get grams from the food later.

export type Amount = { qty: number; unit: string; grams: number | null }
export type Parsed = Amount & {
  raw: string
  name: string
  /** no quantity was typed, so qty is assumed */
  guessed: boolean
}

const UNITS: Record<string, string> = {
  g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g', kg: 'kg', kgs: 'kg',
  ml: 'ml', l: 'l', ltr: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l',
  katori: 'katori', katoris: 'katori', bowl: 'bowl', bowls: 'bowl', cup: 'cup', cups: 'cup',
  plate: 'plate', plates: 'plate', glass: 'glass', glasses: 'glass',
  piece: 'piece', pieces: 'piece', pc: 'piece', pcs: 'piece', slice: 'slice', slices: 'slice',
  tbsp: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  spoon: 'spoon', spoons: 'spoon', scoop: 'scoop', scoops: 'scoop', handful: 'handful', handfuls: 'handful',
}
/** grams per one of the weighed units; ml is treated as 1 g */
export const WEIGHT: Record<string, number> = { g: 1, kg: 1000, ml: 1, l: 1000 }

const WORDS: Record<string, string> = {
  a: '1', an: '1', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7',
  eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12', half: '0.5', quarter: '0.25',
}

const NUM = String.raw`\d+\s*/\s*[1-9]\d*|\d*\.?\d+`
const UNIT = Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|')
const LEADING = new RegExp(String.raw`^(${NUM})(?:\s*x(?=\s))?(?:\s*(${UNIT})\b)?\s*(.*)$`)
const TRAILING = new RegExp(String.raw`^(.*?)(?:\s+x\s*|\s+)(${NUM})(?:\s*(${UNIT}))?$`)
const BARE_UNIT = new RegExp(String.raw`^(${UNIT})\b\s*(.*)$`)

const toNumber = (s: string) => {
  const [a, b] = s.split('/').map(Number)
  return b ? a / b : a
}

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/(\d)?\s*([½¼¾])/g, (_, d: string | undefined, f: string) => {
      const v = f === '½' ? 0.5 : f === '¼' ? 0.25 : 0.75
      return ` ${Number(d ?? 0) + v} `
    })
    .replace(/×/g, 'x')
    // "1,000" is one number, not two foods
    .replace(/(?<=(?:^|[,+&;] ?)\d{1,3}),(?=\d{3}(?!\d))/g, '')
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)(?= and (?:a )?half\b)/g, (w) => WORDS[w])
    .replace(/\b(\d+) (\d)\/([234])\b/g, (_, n: string, a: string, b: string) => `${+n + +a / +b}`)
    .replace(/(\d+) and (?:a )?half\b/g, (_, n: string) => `${n}.5`)
    .replace(/\s+/g, ' ')
    .trim()
}

export function parseSegment(segment: string): Parsed {
  const raw = segment.trim()
  const text = normalise(raw)
    .replace(/[.!?]+$/, '')
    .replace(/^(?:(?:i|also|then|plus|had|ate|some|just)\s+)+/, '')
    .replace(/\s+(?:for (?:breakfast|lunch|snack|dinner)|today)$/, '')
    .replace(/^(?:half an?|an? half)\b/, '0.5')
    .replace(/^(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|quarter)\b/, (w) => WORDS[w])

  let qty: number | null = null
  let unit = ''
  let name = text
  let m: RegExpMatchArray | null
  if ((m = text.match(LEADING))) {
    qty = toNumber(m[1])
    unit = m[2] ? UNITS[m[2]] : ''
    name = m[3]
    // "0.5 a cup" is not a thing, but "1 bowl" after "a" is: "a bowl dal"
    const rest = !unit && name.match(BARE_UNIT)
    if (rest) [unit, name] = [UNITS[rest[1]], rest[2]]
  } else if (!/\bchicken 65$/.test(text) && (m = text.match(TRAILING))) { // a dish, not a count
    qty = toNumber(m[2])
    unit = m[3] ? UNITS[m[3]] : ''
    name = m[1]
  } else if ((m = text.match(BARE_UNIT)) && !WEIGHT[UNITS[m[1]]]) { // "gram flour" is a food
    unit = UNITS[m[1]]
    name = m[2]
  }
  const guessed = qty === null
  const n = qty ?? 1
  return {
    raw,
    name: name.replace(/^(?:of|the)\s+/, '').trim(),
    qty: n,
    unit,
    grams: WEIGHT[unit] && !guessed ? n * WEIGHT[unit] : null,
    guessed,
  }
}

/** "2 roti, dal and 150g paneer" → one row per food. Nothing typed is dropped. */
export function parseText(text: string): Parsed[] {
  return normalise(text.replace(/\n/g, ','))
    .split(/\s*(?:[,+&;]|\band\b)\s*/)
    .filter(Boolean)
    .map(parseSegment)
}
