import { useState } from 'react'
import { useData } from '../data/context'
import { shortDate, dailyTrend } from '../lib/trend'
import { kilos } from '../lib/story'
import { useToday } from '../lib/useToday'
import { Sheet } from './Sheet'
import { Button } from '@/components/ui/button'
import { SheetClose } from '@/components/ui/sheet'

// fixed scatter so it does not jump between renders
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({ left: `${(i * 37) % 96}%`, top: `${(i * 53) % 90}%`, rotate: `${(i * 71) % 180}deg`, lime: i % 3 !== 0 }))

/** Shown once, on the next open after the trend passes another whole kilo. */
export function Milestone({ userId }: { userId: string }) {
  const { data } = useData()
  const today = useToday()
  const key = `dusk:milestone:${userId}`
  const [seen, setSeen] = useState(() => Number(localStorage.getItem(key)) || 0)
  const profile = data.profiles[0]
  const series = dailyTrend(data.weight_logs, today)
  const kg = profile ? kilos(series, profile.goal) : 0
  if (!profile || kg <= seen) return null

  const way = profile.goal === 'lose' ? 'down' : 'up'
  const close = () => { localStorage.setItem(key, String(kg)); setSeen(kg) }
  const days = series.length
  const meals = data.log_entries.length
  const share = () => void navigator.share({ text: `${kg} kg ${way} after ${days} days with dusk.` }).catch(() => {})

  return (
    <Sheet label="milestone" onClose={close}>
      <div aria-hidden className="relative h-40">
        {CONFETTI.map((c, i) => (
          <span key={i} className={`absolute h-[3px] w-2 animate-fall rounded-[1px] ${c.lime ? 'bg-lime' : 'bg-amber'}`} style={{ left: c.left, top: c.top, rotate: c.rotate, animationDelay: `${(i % 9) * 40}ms` }} />
        ))}
      </div>
      <p className="label !text-lime">Milestone · {shortDate(today, today)}</p>
      <p className="font-serif text-hero">{kg} kg</p>
      <h2 className="font-serif text-title">{way} since you started. The trend says so, not one lucky weigh-in.</h2>
      <dl className="grid grid-cols-2 border-t border-line1">
        {[[days, 'days in'], [meals, 'meals logged']].map(([v, l]) => (
          <div key={l} className="flex flex-col-reverse gap-1.5 pt-3.5">
            <dt className="text-caption text-ink2">{l}</dt>
            <dd className="font-serif text-stat">{v}</dd>
          </div>
        ))}
      </dl>
      <SheetClose asChild><Button type="button">Keep going</Button></SheetClose>
      {'share' in navigator && <button type="button" className="min-h-11 text-body text-ink2" onClick={share}>Share this</button>}
    </Sheet>
  )
}
