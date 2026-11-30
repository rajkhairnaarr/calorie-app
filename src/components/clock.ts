/** The one time format in the app: "2:41 PM". */
export const clock = (d: Date | string) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** "12 min" / "1 h 29 min" since `from`. */
export function since(from: string, now: Date) {
  const m = Math.max(0, Math.floor((now.getTime() - new Date(from).getTime()) / 60_000))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`
}
