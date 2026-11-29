import { useEffect, useMemo, useRef, useState } from 'react'
import { ArtCard, TopRow } from '../components/ArtCard'
import { Calendar } from '../components/log/Calendar'
import { ItemSheet } from '../components/log/ItemSheet'
import { Timeline } from '../components/log/Timeline'
import { MacroBars } from '../components/MacroBars'
import { useData } from '../data/context'
import { parseCorrection, resolveTarget, type Correction } from '../lib/corrections'
import { addDays, localDate, parseDate } from '../lib/dates'
import { amountLabel, buildItem, correct, MEALS, mealFor, recentFor, withAmount } from '../lib/logging'
import { createMatcher, loadSeed } from '../lib/match'
import { parseText } from '../lib/parser'
import { DAY_LABEL, planFor } from '../lib/targets'
import { dayTotals, NO_MACROS } from '../lib/totals'
import type { Food, FoodAlias, LogEntry, LogItem, Meal } from '../lib/types'

export type ScreenProps = { userId: string; initial: string; onSettings: () => void }

type Toast = { text: string; undo?: () => void }
type Choice = { question: string; options: { label: string; pick: () => void }[] }

const TOAST_MS = 10_000

/** local date that stays right when the app is reopened the next day */
function useToday() {
  const [today, setToday] = useState(localDate)
  useEffect(() => {
    const refresh = () => setToday(localDate())
    document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 60_000)
    return () => { document.removeEventListener('visibilitychange', refresh); clearInterval(timer) }
  }, [])
  return today
}

export function Log({ initial, onSettings }: ScreenProps) {
  const { data, put, del } = useData()
  const today = useToday()
  const [picked, setPicked] = useState<string | null>(null)
  const date = picked ?? today
  const [calendar, setCalendar] = useState(false)
  const [text, setText] = useState('')
  const [reading, setReading] = useState<{ meal: Meal; text: string } | null>(null)
  const [message, setMessage] = useState('')
  const [toast, setToast] = useState<Toast | null>(null)
  const [choice, setChoice] = useState<Choice | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [changed, setChanged] = useState(() => new Set<string>())
  const [seed, setSeed] = useState<{ foods: Food[]; aliases: FoodAlias[] } | null>(null)
  const [seedFailed, setSeedFailed] = useState(false)
  const touch = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => { loadSeed().then(setSeed, () => setSeedFailed(true)) }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(t)
  }, [toast])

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

  const totals = dayTotals(data.log_entries, data.log_items)
  const eaten = totals.get(date) ?? NO_MACROS
  const plan = planFor(data.targets, date)
  const meal = mealFor()
  const isToday = date === today
  const upNext = isToday ? MEALS.slice(MEALS.indexOf(meal)).find((m) => !rows[m].length) : undefined
  const latest = dayItems.length ? entryOf.get(dayItems[dayItems.length - 1].entry_id)!.meal : undefined
  const over = plan ? Math.round(eaten.kcal) - plan.macros.kcal : 0
  const recent = recentFor(meal, today, data.log_entries, data.log_items)

  const mark = (ids: string[]) => setChanged((s) => new Set([...s, ...ids]))

  /** Replaces `before` with `after`, records the edit and offers Undo. */
  async function change(before: LogItem[], after: LogItem[], summary: string) {
    const kept = new Set(after.map((i) => i.id))
    const entry_id = before[0].entry_id
    const event = { id: crypto.randomUUID(), entry_id, before, after, created_at: new Date().toISOString() }
    mark(after.map((i) => i.id))
    setToast({
      text: summary,
      undo: () => {
        void put('log_items', before)
        void del('edit_events', [event.id])
        setChanged((s) => new Set([...s].filter((id) => !before.some((i) => i.id === id))))
        setToast({ text: 'undone' })
      },
    })
    if (after.length) await put('log_items', after)
    const gone = before.filter((i) => !kept.has(i.id)).map((i) => i.id)
    if (gone.length) await del('log_items', gone)
    await put('edit_events', [event])
  }

  const describe = (before: LogItem[], after: LogItem[]) => {
    if (!after.length) return `removed ${before.map((i) => i.name).join(', ')}`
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
      setMessage(`couldn’t find that in ${isToday ? 'today’s' : 'this day’s'} log. try the food’s name, or tap the row.`)
      void miss(phrase)
      return false
    }
    const withTargets = (t: LogItem[]) => {
      if (c.kind !== 'swap') return applyCorrection(c, t)
      const found = matcher.match(c.to)
      if (found.food && !found.guessed) return applyCorrection(c, t, found.food)
      const options = found.food ? [found.food, ...found.candidates.filter((f) => f.id !== found.food!.id)] : found.candidates
      if (!options.length) {
        setMessage(`don’t know “${c.to}” yet. tap the row, then swap food to add it.`)
        void miss(phrase)
        return
      }
      setChoice({ question: `which food is “${c.to}”?`, options: options.slice(0, 4).map((f) => ({ label: f.name, pick: () => applyCorrection(c, t, f) })) })
    }
    // "half of that" is meant for several rows; anything else with 2+ hits has to ask
    if (targets.length === 1 || (c.kind === 'scale' && !c.ref.name && !c.ref.old)) withTargets(targets)
    else setChoice({ question: 'which one?', options: targets.slice(0, 5).map((i) => ({ label: `${i.name} · ${amountLabel(i)}`, pick: () => { setChoice(null); withTargets([i]) } })) })
    return true
  }

  async function addItems(rawText: string, build: (entry_id: string) => LogItem[]) {
    const now = new Date()
    // back-dated logs keep the clock time but sit on the chosen date
    const entry: LogEntry = { id: crypto.randomUUID(), local_date: date, meal: mealFor(now), raw_text: rawText, created_at: now.toISOString() }
    const items = build(entry.id)
    await put('log_entries', [entry])
    await put('log_items', items)
    setToast({
      text: `added to ${entry.meal}: ${items.map((i) => i.name).join(', ')}`,
      undo: () => {
        void del('log_items', items.map((i) => i.id)).then(() => del('log_entries', [entry.id]))
        setToast({ text: 'undone' })
      },
    })
  }

  async function submit() {
    const phrase = text.trim()
    if (!phrase || !seed) return
    setMessage('')
    setChoice(null)
    const c = parseCorrection(phrase)
    if (c) {
      if (runCorrection(c, phrase)) setText('')
      return
    }
    const parts = parseText(phrase)
    if (!parts.length) return setMessage('couldn’t read that. try “1 bowl dal”.')
    setText('')
    setReading({ meal: mealFor(), text: phrase })
    const found = parts.map((p) => ({ p, m: matcher.match(p.name) }))
    for (const { p, m } of found) if (!m.food) void miss(p.raw)
    await addItems(phrase, (entry_id) => found.map(({ p, m }, n) => buildItem(p, m.food, m.guessed, entry_id, n)))
    setReading(null)
  }

  const swipe = (x: number, y: number) => {
    const from = touch.current
    touch.current = null
    if (!from) return
    const dx = x - from.x
    if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(y - from.y)) return
    const next = addDays(date, dx < 0 ? 1 : -1)
    if (next <= today) setPicked(next === today ? null : next)
  }

  const item = editing ? dayItems.find((i) => i.id === editing) : undefined
  const weekdayName = parseDate(date).toLocaleDateString('en-GB', { weekday: 'long' }).toLowerCase()
  const shortDate = parseDate(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).toLowerCase()
  const context = !plan ? shortDate
    : over > 0 ? `${DAY_LABEL[plan.type]} · ${Math.round(eaten.kcal).toLocaleString('en-IN')} of ${plan.macros.kcal.toLocaleString('en-IN')} kcal`
    : `${DAY_LABEL[plan.type]} · ${(-over).toLocaleString('en-IN')} kcal left`
  const headline = over > 0 ? `${over.toLocaleString('en-IN')} above plan ${isToday ? 'today' : `on ${weekdayName}`}`
    : isToday ? `what did you have for ${meal}?` : `what did you eat on ${weekdayName}?`

  return (
    <>
      <ArtCard slot={0} height={424}>
        <TopRow label={`${isToday ? 'today' : shortDate} ▾`} onLabel={() => setCalendar(true)} initial={initial} onAvatar={onSettings} />
        <div className="flex-1" />
        <p className="text-eyebrow text-white/90">{context}</p>
        <h1 className="mt-2 text-headline">{headline}</h1>
        {over > 0 && <p className="mt-2 text-body text-white/90">one day barely moves your trend. tomorrow’s plan stays the same.</p>}
        {recent.length > 0 && (
          <div className="mt-4.5 flex flex-wrap gap-2">
            {recent.map((r) => (
              <button key={r.food_id} type="button" disabled={!seed}
                onClick={() => addItems(r.name, (entry_id) => [{ ...withAmount(r, foodOf(r.food_id), r), id: crypto.randomUUID(), entry_id, position: 0, source: 'manual' }])}
                className="hit rounded-full bg-glass px-3 py-2.5 text-caption">
                + {r.unit ? r.name : `${r.qty} ${r.name}`}
              </button>
            ))}
          </div>
        )}
        <form className="mt-2.5 flex h-14 items-center gap-2.5 rounded-full bg-glassdark pl-5 pr-[7px]" onSubmit={(e) => { e.preventDefault(); void submit() }}>
          <input
            aria-label="what did you eat"
            value={text}
            maxLength={300}
            enterKeyHint="send"
            onChange={(e) => setText(e.target.value)}
            placeholder={over > 0 ? 'add something else' : 'e.g. 1 bowl curd, a banana'}
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-white placeholder:text-ink2 focus:outline-none"
          />
          <button type="submit" aria-label="add" disabled={!text.trim() || !seed} className="hit flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-ink text-[18px] font-bold text-onlight disabled:opacity-50">↑</button>
        </form>
        {(message || seedFailed) && (
          <p role="alert" className="mt-2.5 rounded-card bg-glassdark px-4 py-3 text-small">
            {seedFailed ? 'couldn’t load the food list. reload the page to try again.' : message}
          </p>
        )}
        {choice && (
          <div role="group" aria-label={choice.question} className="mt-2.5 flex flex-wrap items-center gap-2 rounded-card bg-glassdark px-4 py-3">
            <span className="w-full text-small">{choice.question}</span>
            {choice.options.map((o) => (
              <button key={o.label} type="button" onClick={o.pick} className="min-h-11 rounded-full bg-glass px-3.5 text-caption">{o.label}</button>
            ))}
            <button type="button" onClick={() => setChoice(null)} className="min-h-11 px-2 text-caption text-ink2">cancel</button>
          </div>
        )}
      </ArtCard>

      <div
        className="flex flex-1 flex-col gap-5 px-5.5 pb-6 pt-4"
        onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
        onTouchEnd={(e) => swipe(e.changedTouches[0].clientX, e.changedTouches[0].clientY)}
      >
        {plan && <MacroBars eaten={eaten} plan={plan.macros} layout={over > 0 ? 'stack' : 'row'} />}
        {dayItems.length || upNext || reading ? (
          <Timeline key={date} rows={rows} latest={over > 0 ? undefined : latest} upNext={upNext} changed={changed} reading={reading} onItem={(i) => setEditing(i.id)} />
        ) : (
          <p className="text-body text-ink3">nothing logged on this day. type what you ate above.</p>
        )}
      </div>

      {toast && (
        <div role="status" className="fixed inset-x-2 bottom-[92px] z-40 mx-auto flex max-w-[414px] animate-rise items-center gap-3 rounded-card bg-sheet px-4 py-2 text-small shadow-xl">
          <span className="flex-1 py-1.5">{toast.text}</span>
          {toast.undo && <button type="button" className="min-h-11 px-2 font-semibold" onClick={toast.undo}>undo</button>}
        </div>
      )}

      {calendar && (
        <Calendar selected={date} today={today} totals={totals} targets={data.targets} onClose={() => setCalendar(false)}
          onPick={(d) => { setPicked(d === today ? null : d); setCalendar(false); setMessage(''); setChoice(null); setToast(null) }} />
      )}

      {item && (
        <ItemSheet
          item={item}
          entry={entryOf.get(item.entry_id)!}
          food={foodOf(item.food_id)}
          matcher={matcher}
          onClose={() => setEditing(null)}
          onRemove={() => { setEditing(null); void change([item], [], `removed ${item.name}`) }}
          onSave={async (next, toMeal, added) => {
            setEditing(null)
            if (added) await put('foods', [added])
            const entry = entryOf.get(item.entry_id)!
            if (toMeal !== entry.meal) {
              // moving one row of a shared entry gives it its own entry
              const alone = dayItems.filter((i) => i.entry_id === entry.id).length === 1
              const target = alone ? { ...entry, meal: toMeal } : { ...entry, id: crypto.randomUUID(), meal: toMeal }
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
