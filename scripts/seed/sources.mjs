// Readers for the downloaded tables in data/raw (untrusted data: parsed as text, never executed).
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const unzip = (zip, member) => execFileSync('unzip', ['-p', zip, member], { maxBuffer: 1 << 28 }).toString()

export function csv(text) {
  const rows = [[]]
  for (const [, quoted, plain, sep] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1).push(quoted !== undefined ? quoted.replace(/""/g, '"') : plain)
    if (sep !== ',') rows.push([])
  }
  return rows.filter((r) => r.length > 1)
}

const xml = (s) =>
  s.replace(/&(amp|lt|gt|quot|apos);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[e])

export function xlsx(file) {
  const strings = unzip(file, 'xl/sharedStrings.xml')
    .split('</si>')
    .map((si) => xml([...si.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((m) => m[1]).join('')))
  const [head, ...rows] = unzip(file, 'xl/worksheets/sheet1.xml')
    .split('</row>')
    .map((row) => {
      const out = {}
      for (const chunk of row.split('<c ').slice(1)) {
        const col = chunk.match(/^r="([A-Z]+)/)?.[1]
        const v = chunk.match(/<v>([^<]*)<\/v>/)?.[1]
        if (col && v !== undefined) out[col] = /^[^>]*t="s"/.test(chunk) ? strings[Number(v)] : xml(v)
      }
      return out
    })
    .filter((r) => Object.keys(r).length)
  return rows.map((r) => Object.fromEntries(Object.entries(head).map(([col, name]) => [name, r[col]])))
}

/** each source: code -> { name, kcal, protein, carbs, fat } per 100 g */
export function indb(file) {
  return new Map(
    xlsx(file).map((r) => [
      r.food_code,
      { name: r.food_name, kcal: +r.energy_kcal, protein: +r.protein_g, carbs: +r.carb_g, fat: +r.fat_g, servingUnit: r.servings_unit, servingKcal: +r.unit_serving_energy_kcal },
    ]),
  )
}

export function ifct(file) {
  const [head, ...rows] = csv(readFileSync(file, 'utf8'))
  // headers read "Total Fat; fatce"
  const [code, name, enerc, protein, fat, carbs] = ['code', 'name', 'enerc', 'protcnt', 'fatce', 'choavldf'].map((k) =>
    head.findIndex((h) => h.endsWith(`; ${k}`)),
  )
  // IFCT energy is in kJ
  return new Map(
    rows.map((r) => [r[code], { name: r[name], kcal: +r[enerc] / 4.184, protein: +r[protein], carbs: +r[carbs], fat: +r[fat] }]),
  )
}

export function usda(zip) {
  const dir = 'FoodData_Central_sr_legacy_food_csv_2018-04'
  const table = (f) => csv(unzip(zip, `${dir}/${f}`))
  const out = new Map(table('food.csv').slice(1).map((r) => [r[0], { name: r[2] }]))
  // nutrient ids: energy kcal, protein, carbohydrate by difference, total fat
  const keys = { 1008: 'kcal', 1003: 'protein', 1005: 'carbs', 1004: 'fat' }
  const [head, ...rows] = table('food_nutrient.csv')
  const [id, nutrient, amount] = ['fdc_id', 'nutrient_id', 'amount'].map((h) => head.indexOf(h))
  for (const r of rows) if (keys[r[nutrient]] && out.has(r[id])) out.get(r[id])[keys[r[nutrient]]] = +r[amount]
  return out
}
