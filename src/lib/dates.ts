// local_date is the user's calendar date. Never toISOString() or new Date('YYYY-MM-DD'): both are UTC.
export function localDate(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return localDate(d)
}

/** 0 = Monday … 6 = Sunday */
export function weekday(s: string): number {
  return (parseDate(s).getDay() + 6) % 7
}
