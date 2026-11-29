export type ScreenProps = { userId: string; initial: string; onSettings: () => void }

export const fmt = (n: number) => Math.round(n).toLocaleString('en-IN')

// --forecast-line / --forecast-band from design/tokens.css; not in the Tailwind config yet.
export const FORECAST_LINE = 'rgba(242,241,236,.6)'
export const FORECAST_BAND = 'rgba(242,241,236,.14)'
