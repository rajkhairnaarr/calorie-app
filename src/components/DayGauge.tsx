import type { ReactNode } from 'react'
import { gaugeTicks, TICKS, type Tick } from '../lib/gauge'

const STROKE: Record<Tick, string> = { meal: 'stroke-accent', meal2: 'stroke-accent/55', marker: 'stroke-ink', over: 'stroke-ink2', empty: 'stroke-track' }

/** The day's budget as a ticked half-circle with the number inside it. */
export function DayGauge({ mealKcal, plan, children }: { mealKcal: number[]; plan: number; children: ReactNode }) {
  return (
    <div className="relative">
      <svg aria-hidden viewBox="0 0 342 180" className="block w-full" fill="none" strokeLinecap="round">
        {gaugeTicks(mealKcal, plan).map((t, i) => {
          const a = Math.PI * (1 + i / (TICKS - 1))
          const inner = t === 'marker' ? 138 : 146
          const outer = t === 'marker' ? 169 : 165
          return (
            <line key={i} className={`transition-[stroke] duration-300 ${STROKE[t]}`} strokeWidth={t === 'marker' ? 3 : 4}
              x1={171 + inner * Math.cos(a)} y1={172 + inner * Math.sin(a)} x2={171 + outer * Math.cos(a)} y2={172 + outer * Math.sin(a)} />
          )
        })}
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1.25 text-center">{children}</div>
    </div>
  )
}
