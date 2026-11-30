import { Apple, ArrowUp, ChevronDown, Moon, Sun, Sunrise } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Calendar } from '../components/log/Calendar'
import { DayGauge } from '../components/DayGauge'
import { ItemSheet } from '../components/log/ItemSheet'
import { showToast } from '../components/Toast'
import { useData } from '../data/context'
import { parseCorrection, resolveTarget, type Correction } from '../lib/corrections'
import { addDays, parseDate } from '../lib/dates'
import { amountLabel, buildItem, correct, MEALS, mealFor, recentFor } from '../lib/logging'
import { createMatcher, loadSeed } from '../lib/match'
import { parseText } from '../lib/parser'
import { DAY_LABEL, planFor } from '../lib/targets'
import { dayTotals, NO_MACROS, sumMacros } from '../lib/totals'
import type { Food, FoodAlias, LogItem, Meal } from '../lib/types'
import { useChangeFade } from '../lib/useChangeFade'
import { useLogger } from '../lib/useLogger'
import { useToday } from '../lib/useToday'
import { Button } from '@/components/ui/button'

type Choice = { question: string; options: { label: string; pick: () => void }[] }

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN')
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' })
const MEAL_ICON = { breakfast: Sunrise, lunch: Sun, snack: Apple, dinner: Moon }
const pill = 'hit flex h-[30px] items-center gap-1.5 self-start whitespace-nowrap rounded-full border border-line2 px-3 text-small'

export function Today({ firstText, onFirstText }: { firstText: string; onFirstText: () => void }) {
  const { data, put, del } = useData()
  const log = useLogger()
  const today = useToday()
  const [picked, setPicked] = useState<string | null>(null)
  const date = picked ?? today
  const [calendar, setCalendar] = useState(false)
  const [text, setText] = useState(firstText)
  // the draft follows the text after a short pause, so half-typed words don't flash "new to us"
  const [typed, setTyped] = useState(firstText)
  const [overrides, setOverrides] = useState<Record<string, LogItem | null>>({})
  const [mealPick, setMealPick] = useState<Meal | null>(null)
  const [message, setMessage] = useState('')
  const [choice, setChoice] = useState<Choice | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [draftEdit, setDraftEdit] = useState<{ key: string; item: LogItem } | null>(null)
  const [open, setOpen] = useState<Partial<Record<Meal, boolean>>>({})
  const [changed, setChanged] = useState(() => new Set<string>())
  const [seed, setSeed] = useState<{ foods: Food[]; aliases: FoodAlias[] } | null>(null)
  const [seedFailed, setSeedFailed] = useState(false)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const saving = useRef(false)

  useEffect(() => { loadSeed().then(setSeed, () => setSeedFailed(true)) }, [])
  useEffect(() => { onFirstText() }, [onFirstText])
  useEffect(() => {
    const t = setTimeout(() => setTyped(text), 300)
    return () => clearTimeout(t)
  }, [text])

  // seeded foods ship with the app; the user's own come from the store
  const foods = useMemo(() => [...new Map([...(seed?.foods ?? []), ...data.foods].map((f) => [f.id, f])).values()], [seed, data.foods])
  const matcher = useMemo(() => createMatcher(foods, [...(seed?.aliases ?? []), ...data.food_aliases]), [foods, seed, data.food_aliases])
  const foodOf = (id: string | null) => foods.find((f) => f.id === id)

  const entries = data.log_entries.filter((e) => e.local_date === date).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const entryOf = new Map(entries.map((e) => [e.id, e]))
  const dayItems = data.log_items
    .filter((i) => entryOf.has(i.entry_id))
    .sort((a, b) => entryOf.get(a.entry_id)!.created_at.localeCompare(entryOf.get(b.entry_id)!.created_at) || a.position - b.position)
  const rows = Object.fromEntries(MEALS.map((m) => [m, dayItems.filter((i) => entryOf.get(i.entry_id)!.meal === m)])) as Record<Meal, LogItem[]>

  const eaten = dayTotals(data.log_entries, data.log_items).get(date) ?? NO_MACROS
  const plan = planFor(data.targets, date)
  const meal = mealPick ?? mealFor()
  const isToday = date === today
  const upNext = isToday ? MEALS.slice(MEALS.indexOf(mealFor())).find((m) => !rows[m].length) : undefined
  const latest = dayItems.length ? entryOf.get(dayItems[dayItems.length - 1].entry_id)!.meal : undefined
  const left = plan ? plan.macros.kcal - Math.round(eaten.kcal) : null
  const hero = useChangeFade<HTMLSpanElement>(left)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])
  const recent = recentFor(mealFor(), today, data.log_entries, data.log_items)

  const mark = (ids: string[]) => setChanged((s) => new Set([...s, ...ids]))

  /** Replaces `before` with `after`, records the edit and offers Undo. */
  async function change(before: LogItem[], after: LogItem[], summary: string) {
    const kept = new Set(after.map((i) => i.id))
    const entry_id = before[0].entry_id
    const event = { id: crypto.randomUUID(), entry_id, before, after, created_at: new Date().toISOString() }
    mark(after.map((i) => i.id))
    setChoice(null)
    const write = (async () => {
      if (after.length) await put('log_items', after)
      const gone = before.filter((i) => !kept.has(i.id)).map((i) => i.id)
      if (gone.length) await del('log_items', gone)
      await put('edit_events', [event])
    })()
    showToast({
      text: summary,
      undo: () => {
        // after the first write, or its delete could land after the restore
        void write.then(() => Promise.all([put('log_items', before), del('edit_events', [event.id])]))
        setChanged((s) => new Set([...s].filter((id) => !before.some((i) => i.id === id))))
        showToast({ text: 'Undone' })
      },
    })
    await write
  }

  const describe = (before: LogItem[], after: LogItem[]) => {
    if (!after.length) return `Removed ${before.map((i) => i.name).join(', ')}`
    return before
      .map((b, n) => (b.name === after[n].name ? `${b.name}: ${amountLabel(b)} → ${amountLabel(after[n])}` : `${b.name} → ${after[n].name}`))
      .join(', ')
  }

  const miss = (phrase: string) => put('parse_misses', [{ id: crypto.randomUUID(), phrase: phrase.slice(0, 200), created_at: new Date().toISOString() }])

  function applyCorrection(c: Correction, targets: LogItem[], swapTo?: Food) {
    setChoice(null)
    const after = correct(c, targets, foodOf, swapTo)
    void change(targets, after, describe(targets, after))
  }

  function runCorrection(c: Correction, phrase: string): boolean {
    const newestFirst = [...dayItems].reverse()
    const targets = resolveTarget(c, newestFirst, matcher.matches)
    if (!targets.length) {
      setMessage(`Couldn’t find that in ${isToday ? 'today’s' : 'this day’s'} log. Try the food’s name, or tap the row.`)
      void miss(phrase)
      return false
    }
    const withTargets = (t: LogItem[]) => {
      if (c.kind !== 'swap') return applyCorrection(c, t)
      const found = matcher.match(c.to)
      if (found.food && !found.guessed) return applyCorrection(c, t, found.food)
      const options = found.food ? [found.food, ...found.candidates.filter((f) => f.id !== found.food!.id)] : found.candidates
      if (!options.length) {
        setMessage(`Don’t know “${c.to}” yet. Tap the row, then swap food to add it.`)
        void miss(phrase)
        return
      }
      setChoice({ question: `Which food is “${c.to}”?`, options: options.slice(0, 4).map((f) => ({ label: f.name, pick: () => applyCorrection(c, t, f) })) })
    }
    // "half of that" is meant for several rows; anything else with 2+ hits has to ask
    if (targets.length === 1 || (c.kind === 'scale' && !c.ref.name && !c.ref.old)) withTargets(targets)
    else setChoice({ question: 'Which one?', options: targets.slice(0, 5).map((i) => ({ label: `${i.name} · ${amountLabel(i)} · ${entryOf.get(i.entry_id)!.meal}`, pick: () => { setChoice(null); withTargets([i]) } })) })
    return true
  }

  /** The rows `phrase` would add, with any edits made in the preview. */
  const draftOf = (phrase: string) =>
    parseCorrection(phrase) ? [] : parseText(phrase).flatMap((p, n) => {
      const key = `${n}:${p.raw}`
      const m = matcher.match(p.name)
      const item = key in overrides ? overrides[key] : buildItem(p, m.food, m.guessed, '', n)
      return item ? [{ key, p, item, candidates: item.food_id ? [] : m.candidates }] : []
    })
  const draft = seed && text.trim() && typed.trim() ? draftOf(typed.trim()) : []
  const draftKcal = sumMacros(draft.map((d) => d.item)).kcal
  const unmatched = draft.filter((d) => !d.item.food_id)

  const reset = () => {
    setText('')
    setTyped('')
    setOverrides({})
    setMealPick(null)
  }

  async function addItems(toMeal: Meal, rawText: string, build: (entry_id: string) => LogItem[]) {
    const done = await log(date, toMeal, rawText, build)
    showToast({
      text: `Added to ${toMeal}: ${done.items.map((i) => i.name).join(', ')}`,
      undo: () => { done.undo(); showToast({ text: 'Undone' }) },
    })
  }

  async function submit() {
    const phrase = text.trim()
    if (!phrase || !seed || saving.current) return
    setMessage('')
    setChoice(null)
    const c = parseCorrection(phrase)
    if (c) {
      if (runCorrection(c, phrase)) reset()
      return
    }
    const rowsToAdd = draftOf(phrase)
    if (!rowsToAdd.length) return setMessage('Couldn’t read that. Try “1 bowl dal”.')
    saving.current = true
    reset()
    for (const r of rowsToAdd) if (!r.item.food_id) void miss(r.p.raw)
    await addItems(meal, phrase, (entry_id) => rowsToAdd.map((r, position) => ({ ...r.item, id: crypto.randomUUID(), entry_id, position })))
    saving.current = false
  }

  // anything still on screen belongs to the day being left
  const goTo = (d: string) => {
    setPicked(d === today ? null : d)
    setMessage('')
    setChoice(null)
    showToast(null)
  }

  const swipe = (x: number, y: number) => {
    const from = touch.current
    touch.current = null
    if (!from) return
    const dx = x - from.x
    if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(y - from.y)) return
    const next = addDays(date, dx < 0 ? 1 : -1)
    if (next <= today) goTo(next)
  }

  const item = editing ? dayItems.find((i) => i.id === editing) : undefined
  const weekdayName = parseDate(date).toLocaleDateString('en-GB', { weekday: 'long' })
  const dateLabel = parseDate(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
  // one bar segment per eaten meal, then what is left of the plan
  const eatenMeals = MEALS.filter((m) => rows[m].length)
  const over = left !== null && left < 0

  return (
    <>
      <div className="flex shrink-0 items-center justify-between px-6 pt-3">
        <button type="button" className="hit flex h-11 items-center gap-1.5 text-row font-medium" onClick={() => setCalendar(true)}>
          {isToday ? 'Today' : weekdayName}<ChevronDown size={16} aria-hidden />
        </button>
        <span className="label flex items-center gap-2">
          {isToday && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-lime motion-safe:animate-pulse" />}
          {dateLabel}{isToday && ` · ${clock(now.toISOString())}`}
        </span>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-4"
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={(e) => swipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}
      >
        {draft.length ? (
          <section aria-label="preview">
            {left !== null && (
              <p className="flex flex-wrap items-baseline gap-x-2.5 py-2">
                <span className="font-serif text-[44px] font-light leading-none text-ink3">{fmt(Math.abs(left))}</span>
                <span aria-hidden className="font-serif text-[28px] text-ink3">→</span>
                <span className={`font-serif text-[44px] font-light leading-none ${left - draftKcal < 0 ? 'text-amber' : ''}`}>{fmt(Math.abs(left - draftKcal))}</span>
                <span className="text-small text-ink2">{left - draftKcal < 0 ? 'above plan' : 'left'} after {meal}</span>
              </p>
            )}
            <div className="flex items-center justify-between py-2">
              <label className="flex items-center text-body font-medium">
                <span className="sr-only">meal</span>
                <select value={meal} onChange={(e) => setMealPick(e.target.value as Meal)} className="min-h-11 bg-transparent text-item capitalize">
                  {MEALS.map((m) => <option key={m} value={m} className="bg-sheet">{cap(m)}</option>)}
                </select>
              </label>
              <span className="label">{draft.length} {draft.length === 1 ? 'item' : 'items'}</span>
            </div>
            <ul>
              {draft.map((d) => (
                <li key={d.key} className="border-t border-line1 py-3">
                  {d.item.food_id ? (
                    <div className="flex items-center gap-3">
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <span className="text-row">{cap(d.item.name)}{d.item.guessed && <span className="text-small text-ink3"> · guessed</span>}</span>
                        <button type="button" className={pill} onClick={() => setDraftEdit({ key: d.key, item: d.item })}>
                          {amountLabel(d.item)}<ChevronDown size={12} aria-hidden />
                        </button>
                      </div>
                      <span className="font-mono text-body">{fmt(d.item.kcal)}</span>
                    </div>
                  ) : (
                    <>
                      <p className="font-serif text-subtitle font-light italic leading-tight text-amber">{cap(d.item.name)} is new to us.</p>
                      <p className="py-1.5 text-body text-ink2">{d.candidates.length ? 'Pick the closest match.' : 'Add it once and it’s yours.'}</p>
                      {d.candidates.slice(0, 2).map((f) => {
                        const option = buildItem(d.p, f, false, '', d.item.position)
                        return (
                          <button key={f.id} type="button" className="flex min-h-13 w-full items-center gap-3 border-t border-line1 text-left"
                            onClick={() => setOverrides({ ...overrides, [d.key]: option })}>
                            <span className="flex-1 text-row">{cap(f.name)} <span className="text-small text-ink3">{amountLabel(option)}</span></span>
                            <span className="font-mono text-body text-ink2">{fmt(option.kcal)}</span>
                          </button>
                        )
                      })}
                      <button type="button" className="min-h-13 w-full border-t border-line1 text-left text-row text-lime"
                        onClick={() => setDraftEdit({ key: d.key, item: d.item })}>
                        Search or add it myself
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <Button type="button" className="mt-2" onClick={() => void submit()}>
              {!unmatched.length ? `Log ${meal} · ${fmt(draftKcal)} kcal`
                : unmatched.length === draft.length ? 'Save now, pick later'
                : `Log ${meal} now, pick ${unmatched.length === 1 ? unmatched[0].item.name : 'the rest'} later`}
            </Button>
          </section>
        ) : (
          <>
            {plan && left !== null && (
              <section aria-label="today so far" className="relative isolate flex flex-col gap-4.5 pb-5 pt-3">
                <div aria-hidden className={`dusk-texture ${over ? 'text-amber' : 'text-lime'}`} />
                <DayGauge mealKcal={eatenMeals.map((m) => sumMacros(rows[m]).kcal)} plan={plan.macros.kcal}>
                  <h1 className="flex flex-col items-center gap-1.25">
                    <span ref={hero} className={`font-serif text-[88px] font-light leading-[0.85] tracking-[-0.05em] ${over ? 'text-amber' : ''}`}>{fmt(Math.abs(left))}</span>
                    <span className="text-body text-ink2">kcal {over ? 'above plan,' : 'left of'} {fmt(plan.macros.kcal)}</span>
                  </h1>
                </DayGauge>
                {plan.type !== 'steady' && <p className="label text-center">{DAY_LABEL[plan.type]}</p>}
                {over && <p className="text-center text-small text-ink2">One day barely moves your trend. Tomorrow’s plan stays the same.</p>}
                <dl className="grid grid-cols-3 gap-2">
                  {(['protein', 'carbs', 'fat'] as const).map((k) => (
                    <div key={k} className="flex flex-col gap-2 rounded-card border border-line1 bg-card px-3 py-2.5">
                      <dt className="label">{k}</dt>
                      <dd className="whitespace-nowrap text-body">{fmt(eaten[k])}<span className="text-ink3"> / {plan.macros[k]} g</span></dd>
                      <dd aria-hidden className="h-[3px] overflow-hidden rounded-sm bg-track">
                        <span className={`block h-full origin-left transition-transform duration-300 ease-out-strong ${Math.round(eaten[k]) > plan.macros[k] ? 'bg-hatch' : 'bg-lime'}`} style={{ transform: `scaleX(${Math.min(1, eaten[k] / (plan.macros[k] || 1))})` }} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            <ol key={date}>
              {MEALS.map((m) => {
                const items = rows[m]
                const done = items.length > 0
                const Icon = MEAL_ICON[m]
                const expanded = done && (open[m] ?? (m === latest && !over))
                const first = done ? entryOf.get(items[0].entry_id)!.created_at : null
                return (
                  <li key={m} className="border-t border-line1">
                    <button type="button" aria-expanded={done ? expanded : undefined}
                      onClick={() => { if (done) setOpen({ ...open, [m]: !expanded }); else { setMealPick(m); input.current?.focus() } }}
                      className="grid w-full grid-cols-[48px_minmax(0,1fr)_auto] items-start gap-3 py-3.5 text-left">
                      <span className="font-mono text-micro leading-5 text-ink3">{first ? clock(first) : '—'}</span>
                      <span className="flex min-w-0 flex-col gap-1.25">
                        <span className={`flex items-center gap-2 text-row ${done ? '' : 'text-ink2'}`}>
                          <Icon size={16} aria-hidden className={`shrink-0 ${m === upNext ? 'text-lime' : 'text-ink3'}`} />{cap(m)}
                        </span>
                        {!expanded && (
                          <span className={`truncate text-small ${m === upNext ? 'text-lime' : 'text-ink3'}`}>
                            {done ? items.map((i) => `${cap(i.name)}, ${amountLabel(i)}`).join(' · ') : m === upNext ? 'Up next' : 'Not logged'}
                          </span>
                        )}
                      </span>
                      <span className={`font-mono text-body ${done ? '' : 'text-ink3'}`}>{done ? fmt(sumMacros(items).kcal) : '+'}</span>
                    </button>
                    {expanded && (
                      <ul className="pb-2 pl-15">
                        {items.map((i) => (
                          <li key={i.id}>
                            <button type="button" onClick={() => setEditing(i.id)}
                              className={`flex min-h-11 w-full animate-rise items-center justify-between gap-3 text-left text-small text-ink2 ${changed.has(i.id) ? '-mx-2 w-[calc(100%+16px)] rounded-row bg-tint px-2' : ''}`}>
                              <span>
                                {cap(i.name)} · {changed.has(i.id) ? `changed to ${amountLabel(i)}` : amountLabel(i)}
                                {!i.food_id ? <span className="text-amber"> · not found, tap to pick</span> : i.guessed && <span className="text-ink3"> · guessed</span>}
                              </span>
                              <span className="font-mono">{i.food_id ? fmt(i.kcal) : '?'}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ol>
          </>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-2.5 px-4 py-2.5">
        {(message || seedFailed) && (
          <p role="alert" className="rounded-card bg-surface px-4 py-3 text-small">
            {seedFailed ? 'Couldn’t load the food list. Reload the page to try again.' : message}
          </p>
        )}
        {choice && (
          <div role="group" aria-label={choice.question} className="flex flex-wrap items-center gap-2 rounded-card bg-surface px-4 py-3">
            <span className="w-full text-small">{choice.question}</span>
            {choice.options.map((o, n) => (
              <button key={n} type="button" onClick={o.pick} className="min-h-11 rounded-full border border-line2 px-3.5 text-small">{o.label}</button>
            ))}
            <button type="button" onClick={() => setChoice(null)} className="min-h-11 px-2 text-small text-ink2">Cancel</button>
          </div>
        )}
        {!text && recent.length > 0 && (
          <div className="flex gap-2 overflow-x-auto overscroll-x-contain py-1">
            {recent.map((r) => (
              <button key={r.food_id} type="button" disabled={!seed}
                onClick={() => addItems(meal, r.name, (entry_id) => [{ ...r, id: crypto.randomUUID(), entry_id, position: 0, source: 'manual', guessed: false }])}
                className="hit h-9 shrink-0 whitespace-nowrap rounded-full border border-line2 px-3.5 text-small">
                + {cap(r.name)}, {amountLabel(r)}
              </button>
            ))}
          </div>
        )}
        <form className="flex h-15 items-center gap-2 rounded-full bg-surface pl-5.5 pr-1.5 shadow-composer focus-within:shadow-composer-focus"
          onSubmit={(e) => { e.preventDefault(); void submit() }}>
          <input
            ref={input}
            id="composer"
            aria-label="what did you eat"
            value={text}
            maxLength={300}
            enterKeyHint="send"
            onChange={(e) => setText(e.target.value)}
            placeholder={!isToday ? `What did you eat on ${weekdayName}?` : over ? 'Add something else' : `What was your ${meal}?`}
            className="h-full min-w-0 flex-1 bg-transparent text-row placeholder:text-ink2 focus:outline-none"
          />
          <Button type="submit" size="send" aria-label="add" disabled={!text.trim() || !seed}>
            <ArrowUp size={20} aria-hidden />
          </Button>
        </form>
      </div>


      {calendar && (
        <Calendar selected={date} today={today} totals={dayTotals(data.log_entries, data.log_items)} targets={data.targets} onClose={() => setCalendar(false)}
          onPick={(d) => { goTo(d); setCalendar(false) }} />
      )}

      {draftEdit && (
        <ItemSheet
          item={draftEdit.item}
          entry={{ id: '', local_date: date, meal, raw_text: '', created_at: new Date().toISOString() }}
          food={foodOf(draftEdit.item.food_id)}
          matcher={matcher}
          onClose={() => setDraftEdit(null)}
          onRemove={() => { setOverrides({ ...overrides, [draftEdit.key]: null }); setDraftEdit(null) }}
          onSave={async (next, toMeal, added) => {
            setOverrides({ ...overrides, [draftEdit.key]: next })
            setMealPick(toMeal)
            setDraftEdit(null)
            if (added) await put('foods', [added])
          }}
        />
      )}

      {item && (
        <ItemSheet
          item={item}
          entry={entryOf.get(item.entry_id)!}
          food={foodOf(item.food_id)}
          matcher={matcher}
          onClose={() => setEditing(null)}
          onRemove={() => { setEditing(null); void change([item], [], `Removed ${item.name}`) }}
          onSave={async (next, toMeal, added) => {
            setEditing(null)
            if (added) await put('foods', [added])
            const entry = entryOf.get(item.entry_id)!
            if (toMeal !== entry.meal) {
              // a moved row gets its own entry, so Undo puts it back by restoring the row
              const target = { ...entry, id: crypto.randomUUID(), meal: toMeal }
              await put('log_entries', [target])
              next = { ...next, entry_id: target.id }
            }
            const summary = toMeal !== entry.meal ? `${next.name} moved to ${toMeal}` : describe([item], [next])
            await change([item], [next], summary)
          }}
        />
      )}
    </>
  )
}
