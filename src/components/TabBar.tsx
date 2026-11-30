import { Clock, TrendingUp, User } from 'lucide-react'
import { TABS, type Tab } from '../lib/route'

const ICONS = { today: Clock, progress: TrendingUp, you: User }

/** Plain, labelled, always visible. The box on Today is the only way to add, so there is no + here. */
export function TabBar({ tab }: { tab: Tab }) {
  return (
    <nav aria-label="main" className="grid shrink-0 grid-cols-3 border-t border-line1 bg-bg pt-1" style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom))' }}>
      {TABS.map((t) => {
        const Icon = ICONS[t]
        const on = t === tab
        return (
          <a key={t} href={`#/${t}`} aria-current={on ? 'page' : undefined} className={`relative flex min-h-[50px] flex-col items-center justify-center gap-1 ${on ? 'text-ink' : 'text-ink3'}`}>
            <Icon size={22} aria-hidden />
            <span className="text-micro capitalize leading-none">{t}</span>
            {on && <span aria-hidden className="absolute top-0 h-0.5 w-6 rounded-full bg-accent" />}
          </a>
        )
      })}
    </nav>
  )
}
