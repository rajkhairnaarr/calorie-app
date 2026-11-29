import { ArtCard, TopRow } from './components/ArtCard'
import { TabBar } from './components/TabBar'
import { TABS, useTab } from './lib/route'

export default function App() {
  const tab = useTab()
  return (
    <div className="mx-auto flex h-dvh max-w-[430px] flex-col">
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <ArtCard slot={TABS.indexOf(tab)} height={424}>
          <TopRow label={tab} initial="d" onAvatar={() => {}} />
          <div className="flex-1" />
          <p className="text-eyebrow text-white/90">dusk</p>
          <h1 className="mt-2 text-headline">{tab} is on its way</h1>
        </ArtCard>
      </main>
      <TabBar tab={tab} />
    </div>
  )
}
