import { AlignLeft, ChartNoAxesColumnIncreasing, Circle, Weight } from 'lucide-react'
import { TABS, type Tab } from '../lib/route'

const ICONS = { log: AlignLeft, day: Circle, trends: ChartNoAxesColumnIncreasing, weight: Weight }

export function TabBar({ tab }: { tab: Tab }) {
  return (
    <nav aria-label="main" className="grid shrink-0 grid-cols-4 border-t border-line1 bg-bg px-3.5 pt-2.5" style={{ paddingBottom: 'max(26px, env(safe-area-inset-bottom))' }}>
      {TABS.map((t) => {
        const Icon = ICONS[t]
        const on = t === tab
        return (
          <a key={t} href={`#/${t}`} aria-current={on ? 'page' : undefined} className={`flex min-h-11 flex-col items-center gap-[5px] ${on ? 'text-ink' : 'text-ink3'}`}>
            <span className={`flex h-7 w-13 items-center justify-center rounded-full ${on ? 'bg-ink text-onlight' : ''}`}>
              <Icon size={16} strokeWidth={2} aria-hidden />
            </span>
            <span className={`text-micro ${on ? '!font-semibold' : ''}`}>{t}</span>
          </a>
        )
      })}
    </nav>
  )
}
