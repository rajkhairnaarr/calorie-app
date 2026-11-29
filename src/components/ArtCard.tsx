import type { ReactNode } from 'react'
import { art } from '../lib/art'

type Props = { slot: number; height?: number; full?: boolean; position?: string; children?: ReactNode }

export function ArtCard({ slot, height, full, position = 'center', children }: Props) {
  const { url, fallback } = art(slot)
  return (
    <div
      className={`relative mx-2 mt-2 flex shrink-0 flex-col overflow-hidden rounded-art ${full ? 'mb-2 flex-1' : ''}`}
      style={{ background: fallback, minHeight: height }}
    >
      <div
        aria-hidden
        className="absolute -inset-[50px] bg-cover"
        style={{ backgroundImage: `url("${url}")`, backgroundPosition: position, filter: 'blur(26px) saturate(1.4)' }}
      />
      <div aria-hidden className={`absolute inset-0 ${full ? 'bg-artfull' : 'bg-art'}`} />
      <div className="relative flex flex-1 flex-col px-4.5 pb-4.5 pt-11 text-white" style={{ minHeight: height }}>
        {children}
      </div>
    </div>
  )
}

export function TopRow({ label, onLabel, initial, onAvatar }: { label: string; onLabel?: () => void; initial: string; onAvatar: () => void }) {
  const pill = 'rounded-full bg-glass px-3.5 py-2.5 text-[14px] font-semibold leading-none'
  return (
    <div className="flex items-center justify-between">
      {onLabel ? (
        <button type="button" onClick={onLabel} className={`hit ${pill}`}>{label}</button>
      ) : (
        <span className={pill}>{label}</span>
      )}
      <button type="button" onClick={onAvatar} aria-label="settings" className="hit flex h-10 w-10 items-center justify-center rounded-full bg-onlight text-[15px] font-semibold text-ink">
        {initial}
      </button>
    </div>
  )
}
