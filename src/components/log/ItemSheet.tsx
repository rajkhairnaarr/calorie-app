import { useState } from 'react'
import { MEALS, withAmount, withFood } from '../../lib/logging'
import type { createMatcher } from '../../lib/match'
import { WEIGHT } from '../../lib/parser'
import type { Food, LogEntry, LogItem, Meal } from '../../lib/types'
import { Segmented } from '../Segmented'
import { Sheet } from '../Sheet'
import { Stepper } from '../Stepper'

type Props = {
  item: LogItem
  entry: LogEntry
  food: Food | undefined
  matcher: ReturnType<typeof createMatcher>
  onSave: (item: LogItem, meal: Meal, added?: Food) => void
  onRemove: () => void
  onClose: () => void
}

const FIELDS = [['kcal', 'kcal per 100 g'], ['protein', 'protein g'], ['carbs', 'carbs g'], ['fat', 'fat g']] as const
const input = 'h-11 w-full rounded-row bg-surface px-3 text-body'

export function ItemSheet({ item, entry, food, matcher, onSave, onRemove, onClose }: Props) {
  const [draft, setDraft] = useState(item)
  const [picked, setPicked] = useState(food)
  const [added, setAdded] = useState<Food>()
  const [meal, setMeal] = useState(entry.meal)
  const [view, setView] = useState<'edit' | 'search' | 'new'>(item.food_id ? 'edit' : 'search')
  const [query, setQuery] = useState('')

  const choose = (f: Food) => {
    // an unmatched row has no real amount yet, so take the typed one against the new food
    setDraft(withFood(draft, f))
    setPicked(f)
    setView('edit')
  }

  const results = query.trim() ? matcher.search(query, 8) : matcher.match(item.name).candidates
  const weighed = !!WEIGHT[draft.unit]
  const set = (qty: number, unit: string) => setDraft(withAmount(draft, picked, { qty, unit }))
  const chips = picked
    ? [...Object.entries(picked.units).map(([unit, g]) => ({ label: `1 ${unit} · ${g} g`, qty: 1, unit, grams: g })), { label: '100 g', qty: 100, unit: 'g', grams: 100 }]
    : []
  const time = new Date(entry.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  return (
    <Sheet label={`edit ${draft.name}`} onClose={onClose}>
      <div className="flex flex-col gap-1.5">
        <span className="text-small text-ink3">{meal} · {time}</span>
        <h2 className="text-title">{draft.name}</h2>
      </div>

      {view === 'search' && (
        <div className="flex flex-col gap-2">
          {!item.food_id && <p className="text-body text-ink2">couldn’t match “{item.name}”. pick the closest food or add it.</p>}
          <input className={input} aria-label="search foods" placeholder="search foods" value={query} onChange={(e) => setQuery(e.target.value)} />
          <ul className="flex flex-col">
            {results.map((f) => (
              <li key={f.id}>
                <button type="button" className="flex min-h-11 w-full justify-between gap-3 border-b border-line1 py-3 text-left text-body" onClick={() => choose(f)}>
                  <span>{f.name}</span>
                  <span className="shrink-0 text-ink3">{Math.round(f.kcal)} kcal / 100 g</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="min-h-11 text-left text-body font-semibold" onClick={() => setView('new')}>+ add food</button>
        </div>
      )}

      {view === 'new' && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            const v = new FormData(e.currentTarget)
            const n = (k: string) => Number(v.get(k)) || 0
            const f: Food = {
              id: crypto.randomUUID(), name: String(v.get('name')).trim().toLowerCase(), source: 'user', units: {},
              kcal: n('kcal'), protein: n('protein'), carbs: n('carbs'), fat: n('fat'), default_g: n('default_g') || 100,
            }
            if (!f.name) return
            setAdded(f)
            choose(f)
          }}
        >
          <label className="flex flex-col gap-1 text-small text-ink2">name<input name="name" required maxLength={60} defaultValue={item.name} className={input} /></label>
          <div className="grid grid-cols-2 gap-3">
            {FIELDS.map(([k, label]) => (
              <label key={k} className="flex flex-col gap-1 text-small text-ink2">{label}<input name={k} type="number" required min={0} max={k === 'kcal' ? 900 : 100} step="any" inputMode="decimal" className={input} /></label>
            ))}
          </div>
          <label className="flex flex-col gap-1 text-small text-ink2">one serving, in grams<input name="default_g" type="number" min={1} max={2000} step="any" defaultValue={100} inputMode="decimal" className={input} /></label>
          <button type="submit" className="btn-primary">add food</button>
        </form>
      )}

      {view === 'edit' && (
        <>
          <Stepper label="portion" unit={weighed ? draft.unit : draft.unit || '×'} value={draft.qty} step={draft.unit === 'g' || draft.unit === 'ml' ? 10 : 0.5} min={draft.unit === 'g' || draft.unit === 'ml' ? 1 : 0.25} max={5000} onChange={(q) => set(q, draft.unit)} />
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => {
              const on = draft.unit === c.unit && draft.qty === c.qty
              return (
                <button key={c.label} type="button" aria-pressed={on} onClick={() => set(c.qty, c.unit)}
                  className={`hit rounded-full border px-3 py-2.5 text-caption ${on ? 'border-ink bg-ink !font-semibold text-onlight' : 'border-line3'}`}>
                  {c.label}
                </button>
              )
            })}
          </div>
          <dl className="grid grid-cols-4 gap-2">
            {(['kcal', 'protein', 'carbs', 'fat'] as const).map((k) => (
              <div key={k} className="flex flex-col gap-1.5 rounded-2xl bg-card p-3">
                <dt className="text-micro text-ink3">{k}</dt>
                <dd className="text-[20px] font-bold leading-none">{Math.round(draft[k])}{k !== 'kcal' && ' g'}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented label="meal" options={MEALS} value={meal} onChange={setMeal} />
            <button type="button" className="hit text-small font-semibold" onClick={() => setView('search')}>swap food</button>
          </div>
          <span className="text-small text-ink2">or just type it: “make the {draft.name.split(',')[0]} 200g”</span>
        </>
      )}

      <div className="flex items-center gap-2.5">
        <button type="button" className="min-h-11 px-3.5 text-body text-ink2" onClick={onRemove}>remove</button>
        {view === 'edit'
          ? <button type="button" className="btn-primary flex-1" onClick={() => onSave(draft, meal, added)}>save</button>
          : <button type="button" className="btn-primary flex-1" onClick={onClose}>close</button>}
      </div>
    </Sheet>
  )
}
