import { addDays, parseDate } from '../../lib/dates'
import { bandHalf, monthName, type Forecast, type TrendDay } from '../../lib/trend'
import { FORECAST_BAND, FORECAST_LINE } from './common'

const W = 346
const H = 190
const PLOT = 176

type Props = { series: TrendDay[]; days: number | null; goal: number | null; cast: Forecast | null; rate: number | null }

/** Hand-drawn SVG, as in the design. `series` is non-empty and ends today. */
export function WeightChart({ series, days, goal, cast, rate }: Props) {
  const shown = days === null ? series : series.slice(-(days + 1))
  const t0 = shown.length - 1
  const now = shown[t0]
  // shortcut: the forecast is drawn at most a year ahead so a very slow rate cannot flatten the history
  const ahead = cast ? Math.min(cast.days, 365) : 0
  const xMax = Math.max(1, t0 + (cast ? ahead + 8 : 0))
  const slope = (rate ?? 0) / 7
  const steps = cast ? [...Array.from({ length: Math.ceil(ahead / 4) }, (_, i) => i * 4), ahead] : []
  const band = steps.map((k) => ({ x: t0 + k, v: now.trend - slope * k, half: bandHalf(k) }))

  const values = [
    ...shown.flatMap((d) => (d.scale === null ? [d.trend] : [d.trend, d.scale])),
    ...band.flatMap((b) => [b.v - b.half, b.v + b.half]),
    ...(goal === null ? [] : [goal]),
  ]
  const yMin = Math.min(...values) - 0.4
  const yMax = Math.max(...values) + 0.4
  const x = (t: number) => +((t / xMax) * W).toFixed(1)
  const y = (v: number) => +(((yMax - v) / (yMax - yMin)) * PLOT + 4).toFixed(1)

  const dots = shown
    .map((d, t) => (d.scale === null ? '' : `M${x(t) - 1.8} ${y(d.scale)}a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0`))
    .join('')
  const line = shown.map((d, t) => `${t ? 'L' : 'M'}${x(t)} ${y(d.trend)}`).join('')
  const area = cast
    ? `M${[...band.map((b) => `${x(b.x)} ${y(b.v + b.half)}`), ...[...band].reverse().map((b) => `${x(b.x)} ${y(b.v - b.half)}`)].join('L')}Z`
    : ''
  const end = band.at(-1)

  const months: { t: number; date: string }[] = []
  for (let t = 0; t <= xMax; t++) {
    const date = addDays(shown[0].date, t)
    if (parseDate(date).getDate() === 1 && x(t) <= W - 22) months.push({ t, date })
  }
  const every = Math.ceil(months.length / 7) || 1

  return (
    <figure className="m-0 shrink-0 px-6 pt-3">
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full overflow-visible"
          role="img"
          aria-label={`trend weight ${shown[0].trend.toFixed(1)} to ${now.trend.toFixed(1)} kg${goal === null ? '' : `, goal ${goal} kg`}`}
        >
          {area && <path d={area} fill={FORECAST_BAND} />}
          {goal !== null && <line x1="0" x2={W} y1={y(goal)} y2={y(goal)} className="stroke-ink opacity-50" strokeDasharray="2 4" />}
          <line x1={x(t0)} x2={x(t0)} y1="0" y2={H} className="stroke-active" />
          <path d={dots} className="fill-dots" />
          <path d={line} fill="none" className="stroke-lime" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {end && <path d={`M${x(t0)} ${y(now.trend)}L${x(end.x)} ${y(end.v)}`} fill="none" stroke={FORECAST_LINE} strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" />}
          <circle cx={x(t0)} cy={y(now.trend)} r="5" className="fill-lime stroke-onlight" strokeWidth="2" />
          {end && goal !== null && ahead === cast!.days && <circle cx={x(end.x)} cy={y(goal)} r="5" className="fill-lime stroke-lime" strokeWidth="2" />}
        </svg>
        {goal !== null && (
          <span aria-hidden className="absolute right-0 text-[11px] font-semibold leading-none text-ink2" style={{ top: `calc(${(y(goal) / H) * 100}% - 16px)` }}>
            Goal {goal}
          </span>
        )}
      </div>
      <div aria-hidden className="relative h-[22px] text-[11px] font-medium leading-none text-ink3">
        {months.filter((_, i) => i % every === 0).map((m) => (
          <span key={m.date} className="absolute bottom-0" style={{ left: `${(x(m.t) / W) * 100}%` }}>{monthName(m.date)}</span>
        ))}
      </div>
      <figcaption className="flex gap-3.5 pt-2.5 text-micro text-ink2">
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-dots" />Daily weigh-ins</span>
        <span className="flex items-center gap-1.5"><span aria-hidden className="h-[2.5px] w-3.5 bg-lime" />Trend</span>
        {cast && <span className="flex items-center gap-1.5"><span aria-hidden className="w-3.5 border-t-[2.5px] border-dashed" style={{ borderColor: FORECAST_LINE }} />Forecast</span>}
      </figcaption>
    </figure>
  )
}
