import type { Data } from '../data/store'

type Cell = string | number
// a leading = + - @ would run as a formula when a spreadsheet opens the file
const cell = (v: Cell) => {
  const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
}
const csv = (head: string[], rows: Cell[][]) => [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')

export function mealsCsv({ log_entries, log_items }: Data) {
  const entries = new Map(log_entries.map((e) => [e.id, e]))
  const rows = log_items
    .flatMap((i) => {
      const e = entries.get(i.entry_id)
      return e ? [{ e, i }] : []
    })
    .sort((a, b) => a.e.local_date.localeCompare(b.e.local_date) || a.e.created_at.localeCompare(b.e.created_at) || a.i.position - b.i.position)
    .map(({ e, i }) => [e.local_date, e.meal, i.name, i.qty, i.unit, i.grams, i.kcal, i.protein, i.carbs, i.fat])
  return csv(['date', 'meal', 'food', 'qty', 'unit', 'grams', 'kcal', 'protein_g', 'carbs_g', 'fat_g'], rows)
}

export const weightsCsv = ({ weight_logs }: Data) =>
  csv(['date', 'kg'], [...weight_logs].sort((a, b) => a.local_date.localeCompare(b.local_date)).map((w) => [w.local_date, w.kg]))

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  // Safari can cancel the download if the URL is revoked straight away
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
