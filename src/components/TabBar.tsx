import { Clock, Plus, TrendingUp, User } from 'lucide-react'
import { flushSync } from 'react-dom'
import { TABS, type Tab } from '../lib/route'

const ICONS = { today: Clock, progress: TrendingUp, you: User }

/** Opens Today and focuses the text box, all inside the tap so phones raise the keyboard. */
function addEntry() {
  if (window.location.hash !== '#/today') {
    // setting location.hash reports the change too late for focus()
    window.history.pushState(null, '', '#/today')
    flushSync(() => window.dispatchEvent(new HashChangeEvent('hashchange')))
  }
  document.getElementById('composer')?.focus()
}

export function TabBar({ tab }: { tab: Tab }) {
  return (
    <nav aria-label="main" className="grid shrink-0 grid-cols-5 border-t border-line1 bg-bg pt-1" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
      {TABS.flatMap((t) => {
        const Icon = ICONS[t]
        const on = t === tab
        const link = (
          <a key={t} href={`#/${t}`} aria-current={on ? 'page' : undefined} className={`flex min-h-[46px] flex-col items-center justify-center gap-1 ${t === 'you' ? 'col-span-2' : ''} ${on ? 'text-lime' : 'text-ink3'}`}>
            <Icon size={22} strokeWidth={1.5} aria-hidden />
            <span className="text-[11px] capitalize leading-none">{t}</span>
          </a>
        )
        if (t !== 'you') return link
        return [
          <button key="add" type="button" aria-label="add entry" onClick={addEntry} className="flex h-[46px] w-[46px] items-center justify-center justify-self-center rounded-full bg-lime text-onlight">
            <Plus size={24} strokeWidth={1.75} aria-hidden />
          </button>,
          link,
        ]
      })}
    </nav>
  )
}
