import { lazy, Suspense, useState } from 'react'
import { AuthGate } from './components/AuthGate'
import { Milestone } from './components/Milestone'
import { TabBar } from './components/TabBar'
import { useData } from './data/context'
import { DataProvider } from './data/DataProvider'
import { useTab } from './lib/route'
import { Onboarding } from './screens/Onboarding'
import { Today } from './screens/Today'
import { You } from './screens/You'
import { Toaster } from '@/components/ui/sonner'

// the chart screen loads on first visit
const Progress = lazy(() => import('./screens/Progress').then((m) => ({ default: m.Progress })))

function Shell({ userId, signOut }: { userId: string; signOut: (() => void) | null }) {
  const { data } = useData()
  const tab = useTab()
  // text typed on the last onboarding step, shown on Today as a draft
  const [firstText, setFirstText] = useState('')
  // onboarding stays up until its last step, though the profile is saved from there
  const [onboarding, setOnboarding] = useState(() => !data.profiles[0])
  const profile = data.profiles[0]

  if (!profile || onboarding) {
    return <Onboarding userId={userId} onDone={(text) => { setFirstText(text); setOnboarding(false); window.location.hash = '#/today' }} />
  }

  return (
    <div className="mx-auto flex h-dvh max-w-[430px] flex-col" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <main className="flex min-h-0 flex-1 flex-col">
        {tab === 'today' && <Today firstText={firstText} onFirstText={() => setFirstText('')} />}
        {tab === 'you' && <You signOut={signOut} />}
        {tab === 'progress' && (
          <Suspense fallback={<p aria-busy="true" className="label px-6 pt-4">Loading</p>}>
            <Progress />
          </Suspense>
        )}
      </main>
      {!signOut && <p className="shrink-0 py-1 text-center font-mono text-micro text-ink3">Saved on this device only</p>}
      <TabBar tab={tab} />
      {/* above the composer on Today, above the tab bar elsewhere */}
      <Toaster bottom={tab === 'today' ? 180 : 96} />
      <Milestone userId={userId} />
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
