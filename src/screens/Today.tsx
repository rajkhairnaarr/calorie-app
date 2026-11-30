import { ArrowUp, ChevronDown } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { clock, since } from '../components/clock'
import { Calendar } from '../components/log/Calendar'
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
const pill = 'hit flex h-[30px] items-center gap-1.5 self-start whitespace-nowrap rounded-full border border-line2 px-3 text-small'

/** Same food, same portion: one row with a count. Display only; every LogItem stays its own row underneath. */
function grouped(items: LogItem[]) {
  const groups = new Map<string, LogItem[]>()
  for (const i of items) {
    const k = `${i.food_id ?? i.name}|${i.qty}|${i.unit}`
    groups.set(k, [...(groups.get(k) ?? []), i])
  }
  return [...groups.entries()]
}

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
  const [expanded, setExpanded] = useState<string | null>(null)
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
  const over = left !== null && left < 0
  const heat = plan ? Math.min(1, eaten.kcal / (plan.macros.kcal || 1)) : 0
  const lastAt = dayItems.length ? entryOf.get(dayItems[dayItems.length - 1].entry_id)!.created_at : null
  // the day in the order it happened, newest meal first so it sits right under the box
  const blocks = MEALS.filter((m) => rows[m].length)
    .map((m) => ({ meal: m, items: rows[m], first: entryOf.get(rows[m][0].entry_id)!.created_at, last: entryOf.get(rows[m][rows[m].length - 1].entry_id)!.created_at }))
    .sort((a, b) => b.last.localeCompare(a.last))
  const afterDraft = left === null ? null : left - draftKcal

  return (
    <>
      <div className="flex shrink-0 items-center justify-between px-6 pt-2">
        <button type="button" className="hit flex h-11 items-center gap-1.5 text-row font-medium" onClick={() => setCalendar(true)}>
          {isToday ? 'Today' : weekdayName}<ChevronDown size={16} aria-hidden className="text-ink3" />
        </button>
        <span className="label flex items-center gap-2">
          {isToday && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent motion-safe:animate-pulse" />}
          {dateLabel}{isToday && ` · ${clock(now)}`}
        </span>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6"
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={(e) => swipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}
      >
        {/* while typing, the preview carries the numbers, so the box rises above the keyboard */}
        {!draft.length && (
        <section aria-label="today so far" className="relative isolate px-6 pb-5 pt-3" style={{ '--heat': heat } as CSSProperties}>
          <div aria-hidden className="dot-field" />
          <p className="label">
            {plan ? `${plan.type !== 'steady' ? `${DAY_LABEL[plan.type]} · ` : ''}plan ${fmt(plan.macros.kcal)}` : 'No plan yet'}
            {isToday && lastAt && ` · last bite ${since(lastAt, now)} ago`}
          </p>
          <h1 className="flex flex-col gap-2 pt-3">
            <span ref={hero} className="font-dot text-[88px] font-extrabold leading-[0.8] tracking-[-0.03em]">{fmt(left === null ? eaten.kcal : Math.abs(left))}</span>
            <span className="text-body text-ink2">{left === null ? 'kcal eaten' : over ? 'kcal over plan. One day barely moves the trend.' : isToday ? 'kcal left today' : 'kcal left'}</span>
          </h1>
          {plan && (
            <div className="flex flex-col gap-3 pt-5">
              <div aria-hidden className="flex h-1 overflow-hidden rounded-full bg-track">
                <span className="bg-ink transition-[width] duration-500 ease-out-strong" style={{ width: `${over ? (plan.macros.kcal / eaten.kcal) * 100 : heat * 100}%` }} />
                {over && <span className="flex-1 bg-hatch" />}
              </div>
              <dl className="flex justify-between gap-3">
                {(['protein', 'carbs', 'fat'] as const).map((k) => (
                  <div key={k} className="flex flex-col gap-1">
                    <dt className="label">{k}</dt>
                    <dd className="whitespace-nowrap text-small">{fmt(eaten[k])}<span className="text-ink3"> / {plan.macros[k]} g{Math.round(eaten[k]) > plan.macros[k] && ' · over'}</span></dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </section>
        )}

        {/* chips scroll sideways and the cursor drags here, so a swipe in this bar never changes the day */}
        <div className="sticky top-0 z-10 flex flex-col gap-2.5 bg-bg/90 px-4 pb-3 pt-1 backdrop-blur" onTouchStart={(e) => e.stopPropagation()}>
          <form className="flex h-14 items-center gap-2 rounded-full bg-surface pl-5 pr-1 shadow-composer transition-shadow focus-within:shadow-composer-focus"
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
          {!text && recent.length > 0 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none]">
              {recent.map((r) => (
                <button key={r.food_id} type="button" disabled={!seed}
                  onClick={() => addItems(meal, r.name, (entry_id) => [{ ...r, id: crypto.randomUUID(), entry_id, position: 0, source: 'manual', guessed: false }])}
                  className="hit h-9 shrink-0 whitespace-nowrap rounded-full border border-line2 px-3.5 text-small text-ink2">
                  <span className="text-ink">+ {cap(r.name)}</span> {amountLabel(r)}
                </button>
              ))}
            </div>
          )}
          {(message || seedFailed) && (
            <p role="alert" className="rounded-card border border-line2 bg-surface px-4 py-3 text-small">
              {seedFailed ? 'Couldn’t load the food list. Reload the page to try again.' : message}
            </p>
          )}
          {choice && (
            <div role="group" aria-label={choice.question} className="flex flex-wrap items-center gap-2 rounded-card border border-line2 bg-surface px-4 py-3">
              <span className="w-full text-small">{choice.question}</span>
              {choice.options.map((o, n) => (
                <button key={n} type="button" onClick={o.pick} className="min-h-11 rounded-full border border-line2 px-3.5 text-small">{o.label}</button>
              ))}
              <button type="button" onClick={() => setChoice(null)} className="min-h-11 px-2 text-small text-ink2">Cancel</button>
            </div>
          )}
        </div>

        {draft.length ? (
          <section aria-label="preview" className="animate-fade px-6 pt-2">
            {left !== null && afterDraft !== null && (
              <p className="flex flex-wrap items-baseline gap-x-2.5 pb-2">
                <span className="font-dot text-[40px] font-extrabold leading-none text-ink3">{fmt(Math.abs(left))}</span>
                <span aria-hidden className="text-[22px] text-ink3">→</span>
                <span className="font-dot text-[40px] font-extrabold leading-none">{fmt(Math.abs(afterDraft))}</span>
                <span className="text-small text-ink2">{afterDraft < 0 ? 'over plan' : 'left'} after {meal}</span>
              </p>
            )}
            <div className="flex items-center justify-between py-1">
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
                      <p className="flex items-center gap-2 text-row"><span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{cap(d.item.name)} is new to us.</p>
                      <p className="py-1.5 text-small text-ink2">{d.candidates.length ? 'Pick the closest match.' : 'Add it once and it’s yours.'}</p>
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
                      <button type="button" className="min-h-13 w-full border-t border-line1 text-left text-row underline decoration-line3 underline-offset-4"
                        onClick={() => setDraftEdit({ key: d.key, item: d.item })}>
                        Search or add it myself
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <Button type="button" className="mt-3" onClick={() => void submit()}>
              {!unmatched.length ? `Log ${meal} · ${fmt(draftKcal)} kcal`
                : unmatched.length === draft.length ? 'Save now, pick later'
                : `Log ${meal} now, pick ${unmatched.length === 1 ? unmatched[0].item.name : 'the rest'} later`}
            </Button>
          </section>
        ) : (
          <section aria-label="the day so far" className="px-6 pt-3">
            {upNext && blocks.length > 0 && (
              <button type="button" onClick={() => { setMealPick(upNext); input.current?.focus() }}
                className="grid min-h-13 w-full grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-2 border-t border-line1 text-left">
                <span className="label">Up next</span>
                <span className="text-row capitalize text-ink2">{upNext}</span>
                <span className="font-mono text-body text-ink3">+</span>
              </button>
            )}
            {!blocks.length ? (
              <div className="flex flex-col gap-2 border-t border-line1 pt-5">
                <p className="text-row">Nothing logged {isToday ? 'yet today' : `on ${weekdayName}`}.</p>
                <p className="text-small text-ink2">Type it the way you’d text a friend: “2 roti, dal and a bowl of curd”. Amounts are optional.</p>
              </div>
            ) : (
              <ol key={date}>
                {blocks.map((b) => (
                  <li key={b.meal} className="border-t border-line1 pb-2 pt-3">
                    <div className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-baseline gap-2 pb-0.5">
                      <span className="whitespace-nowrap font-mono text-micro text-ink3">{clock(b.first)}{clock(b.last) !== clock(b.first) && <span className="block pt-1">–{clock(b.last)}</span>}</span>
                      <h2 className="text-row capitalize">{b.meal}</h2>
                      <span className="font-mono text-body">{fmt(sumMacros(b.items).kcal)}</span>
                    </div>
                    <ul className="pl-[80px]">
                      {grouped(b.items).map(([k, g]) => {
                        const one = g[0]
                        const touched = g.some((i) => changed.has(i.id))
                        return (
                          <li key={k}>
                            <button type="button" aria-expanded={g.length > 1 ? expanded === k : undefined}
                              onClick={() => (g.length > 1 ? setExpanded(expanded === k ? null : k) : setEditing(one.id))}
                              className={`flex min-h-11 w-full animate-rise items-center gap-3 text-left text-small ${touched ? '-mx-2 w-[calc(100%+16px)] rounded-row bg-tint px-2' : ''}`}>
                              <span className="min-w-0 flex-1 text-ink2">
                                {!one.food_id && <span aria-hidden className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle" />}
                                <span className="text-ink">{cap(one.name)}</span>
                                {g.length > 1 && <span className="font-mono text-ink"> ×{g.length}</span>}
                                {' · '}{g.length > 1 ? `${amountLabel(one)} each` : touched ? `changed to ${amountLabel(one)}` : amountLabel(one)}
                                {!one.food_id ? ' · not found, tap to pick' : one.guessed && <span className="text-ink3"> · guessed</span>}
                              </span>
                              <span className="font-mono text-ink2">{one.food_id ? fmt(sumMacros(g).kcal) : '?'}</span>
                            </button>
                            {expanded === k && g.length > 1 && (
                              <ul className="mb-1 border-l border-line2 pl-3">
                                {g.map((i) => (
                                  <li key={i.id}>
                                    <button type="button" onClick={() => setEditing(i.id)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left text-small text-ink2">
                                      <span>{clock(entryOf.get(i.entry_id)!.created_at)} · {amountLabel(i)}</span>
                                      <span className="font-mono">{fmt(i.kcal)}</span>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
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
