import { useState } from 'react'
import { ArtCard, TopRow } from './components/ArtCard'
import { TabBar } from './components/TabBar'
import { useData } from './data/context'
import { DataProvider } from './data/DataProvider'
import { localStore } from './data/store'
import { TABS, useTab } from './lib/route'
import { Onboarding } from './screens/Onboarding'

const LOCAL_USER = 'local'
const store = localStore()

function Shell() {
  const { data } = useData()
  const tab = useTab()
  const [editing, setEditing] = useState(false)
  const profile = data.profiles[0]

  if (!profile || editing) return <Onboarding userId={LOCAL_USER} existing={profile} onDone={() => setEditing(false)} />

  return (
    <div className="mx-auto flex h-dvh max-w-[430px] flex-col">
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <ArtCard slot={TABS.indexOf(tab)} height={424}>
          <TopRow label={tab} initial={profile.name[0]?.toLowerCase() ?? '·'} onAvatar={() => setEditing(true)} />
          <div className="flex-1" />
          <p className="text-eyebrow text-white/90">dusk</p>
          <h1 className="mt-2 text-headline">{tab} is on its way</h1>
        </ArtCard>
      </main>
      <TabBar tab={tab} />
    </div>
  )
}

export default function App() {
  return (
    <DataProvider store={store}>
      <Shell />
    </DataProvider>
  )
}
