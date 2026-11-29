/** The bordered "tomorrow" / "weight trend" card. A link only when it has somewhere to go. */
export function LinkCard({ label, value, href }: { label: string; value: string; href?: string }) {
  const body = (
    <span className="flex flex-col gap-1">
      <span className="text-caption text-ink3">{label}</span>
      <span className="text-item">{value}</span>
    </span>
  )
  const box = 'flex shrink-0 items-center justify-between gap-3 rounded-card border border-line2 px-4 py-3.5'
  return href ? (
    <a href={href} className={box}>
      {body}
      <span aria-hidden className="text-[18px] font-medium">›</span>
    </a>
  ) : (
    <div className={box}>{body}</div>
  )
}
