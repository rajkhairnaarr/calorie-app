import { useEffect, useState } from 'react'
import { localDate } from './dates'

/** local date that stays right when the app is reopened the next day */
export function useToday() {
  const [today, setToday] = useState(localDate)
  useEffect(() => {
    const refresh = () => setToday(localDate())
    document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 60_000)
    return () => { document.removeEventListener('visibilitychange', refresh); clearInterval(timer) }
  }, [])
  return today
}
