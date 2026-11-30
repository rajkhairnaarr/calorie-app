import { Clock, TrendingUp, User } from 'lucide-react'
import { TABS, type Tab } from '../lib/route'

const ICONS = { today: Clock, progress: TrendingUp, you: User }

export function TabBar({ tab }: { tab: Tab }) {
  return (
    <nav aria-label="main" className="grid shrink-0 grid-cols-3 border-t border-line1 bg-bg pt-1" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
      {TABS.map((t) => {
        const Icon = ICONS[t]
        const on = t === tab
        return (
          <a key={t} href={`#/${t}`} aria-current={on ? 'page' : undefined} className={`flex min-h-[46px] flex-col items-center justify-center gap-1 ${on ? 'text-lime' : 'text-ink3'}`}>
            <Icon size={22} strokeWidth={1.5} aria-hidden />
            <span className="text-[11px] capitalize leading-none">{t}</span>
          </a>
        )
      })}
    </nav>
  )
}
