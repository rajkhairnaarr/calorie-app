import { lazy, Suspense, useState } from 'react'
import { AuthGate } from './components/AuthGate'
import { Sheet } from './components/Sheet'
import { TabBar } from './components/TabBar'
import { useData } from './data/context'
import { DataProvider } from './data/DataProvider'
import { useTab } from './lib/route'
import { Log } from './screens/Log'
import { Onboarding } from './screens/Onboarding'

// the chart screens carry Recharts, so they load on first visit
const Day = lazy(() => import('./screens/Day').then((m) => ({ default: m.Day })))
const Trends = lazy(() => import('./screens/Trends').then((m) => ({ default: m.Trends })))
const Weight = lazy(() => import('./screens/Weight').then((m) => ({ default: m.Weight })))
const SCREENS = { log: Log, day: Day, trends: Trends, weight: Weight }

function Shell({ userId, signOut }: { userId: string; signOut: (() => void) | null }) {
  const { data } = useData()
  const tab = useTab()
  const [editing, setEditing] = useState(false)
  const [settings, setSettings] = useState(false)
  const profile = data.profiles[0]

  if (!profile || editing) return <Onboarding userId={userId} existing={profile} onDone={() => setEditing(false)} />

  const Screen = SCREENS[tab]
  return (
    <div className="mx-auto flex h-dvh max-w-[430px] flex-col">
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <Suspense fallback={<div aria-busy="true" aria-label="loading" className="mx-2 mt-2 h-[290px] shrink-0 rounded-art bg-track" />}>
          <Screen userId={userId} initial={profile.name[0]?.toLowerCase() ?? '·'} onSettings={() => setSettings(true)} />
        </Suspense>
      </main>
      {!signOut && <p className="shrink-0 py-1 text-center text-micro text-ink3">saved on this device only</p>}
      <TabBar tab={tab} />
      {settings && (
        <Sheet label="settings" onClose={() => setSettings(false)}>
          <h2 className="text-title">{profile.name}</h2>
          <button type="button" className="btn-primary" onClick={() => { setSettings(false); setEditing(true) }}>edit my plan</button>
          {signOut && <button type="button" className="min-h-11 text-body font-semibold" onClick={signOut}>sign out</button>}
          <p className="text-small text-ink3">
            {signOut ? '' : 'your log is saved in this browser only. clearing site data deletes it. '}
            paintings: national gallery of art, open access.
          </p>
        </Sheet>
      )}
    </div>
  )
}

export default function App() {
  return (
    <AuthGate>
      {({ userId, store, signOut }) => (
        <DataProvider store={store}>
          <Shell userId={userId} signOut={signOut} />
        </DataProvider>
      )}
    </AuthGate>
  )
}
