import type { Macros } from '../lib/types'

const KEYS = ['protein', 'carbs', 'fat'] as const

/** `row` is the Log's three columns, `stack` the Day screen's three lines. */
export function MacroBars({ eaten, plan, layout = 'row', carbsTag }: { eaten: Macros; plan: Macros; layout?: 'row' | 'stack'; carbsTag?: string }) {
  // once anything is above plan, every bar rescales so the plan sits at 82% of the track
  const over = KEYS.some((k) => Math.round(eaten[k]) > plan[k])
  const row = layout === 'row'
  return (
    <div className={row ? 'grid grid-cols-3 gap-3.5' : 'flex flex-col gap-4.5'}>
      {KEYS.map((k) => {
        const have = Math.round(eaten[k])
        const above = Math.max(0, have - plan[k])
        const scale = (n: number) => `${Math.min(100, plan[k] ? (n / plan[k]) * (over ? 82 : 100) : 0)}%`
        return (
          <div key={k} className="flex flex-col gap-1.5">
            <div className={`relative ${row ? 'h-[5px]' : 'h-2'}`}>
              <div className="flex h-full overflow-hidden rounded bg-track">
                <div className="h-full origin-left animate-grow bg-ink" style={{ width: scale(Math.min(have, plan[k])) }} />
                {above > 0 && <div className="h-full bg-hatch" style={{ width: scale(above) }} />}
              </div>
              {over && <div aria-hidden className="absolute left-[82%] top-1/2 h-3.5 w-0.5 -translate-y-1/2 bg-ink3" />}
            </div>
            <span className={`${row ? 'text-caption !leading-[1.2]' : 'text-body'} text-ink3`}>
              {k} <span className="text-ink">{have}</span>{row ? '/' : ' / '}{plan[k]} g{above > 0 && ` · ${above} above`}
              {k === 'carbs' && carbsTag && <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-micro text-onlight">{carbsTag}</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}
