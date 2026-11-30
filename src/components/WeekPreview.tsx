/** Seven bars, tall = high-carb day, outline = low-carb day. */
export function WeekPreview({ highDays, height = 40, onToggle }: { highDays: number[]; height?: number; onToggle?: (d: number) => void }) {
  const NAMES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-7 items-end gap-[5px]" style={{ height: onToggle ? Math.max(height, 44) : height }}>
        {NAMES.map((name, d) => {
          const high = highDays.includes(d)
          const cls = `w-full rounded-[8px] ${high ? 'bg-lime' : 'border-[1.5px] border-line3'}`
          const style = { height: high ? height * 0.9 : height * 0.5 }
          return onToggle ? (
            <button key={name} type="button" aria-pressed={high} aria-label={`${name} high-carb`} onClick={() => onToggle(d)} className="flex h-full items-end">
              <span className={cls} style={style} />
            </button>
          ) : (
            <span key={name} className={cls} style={style} />
          )
        })}
      </div>
      <div aria-hidden className="grid grid-cols-7 gap-[5px] text-center text-[11px] font-medium leading-none text-ink2">
        {NAMES.map((n) => <span key={n}>{n[0].toUpperCase()}</span>)}
      </div>
    </div>
  )
}
