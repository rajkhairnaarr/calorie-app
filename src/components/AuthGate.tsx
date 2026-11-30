import { createClient } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { localStore, type Store } from '../data/store'
import { supabaseStore } from '../data/supabase'
import { SignIn } from '../screens/SignIn'

export type Session = { userId: string; store: Store; signOut: (() => void) | null }
type Children = (session: Session) => ReactNode

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const client = url && anonKey ? createClient(url, anonKey, {
  // OAuth then returns ?code=, which leaves the hash router's # alone
  auth: { flowType: 'pkce' },
}) : null

// one store for the app's lifetime so DataProvider does not reload
const local: Session | null = client ? null : { userId: 'local', store: localStore(), signOut: null }

export function AuthGate({ children }: { children: Children }) {
  return local ? <>{children(local)}</> : <Remote>{children}</Remote>
}

function Remote({ children }: { children: Children }) {
  // undefined while the saved session is being read
  const [userId, setUserId] = useState<string | null>()

  useEffect(() => {
    // fires once with the stored session, then on every sign in and out
    const { data } = client!.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  const session = useMemo<Session | null>(
    () => userId ? { userId, store: supabaseStore(client!), signOut: () => void client!.auth.signOut({ scope: 'local' }) } : null,
    [userId],
  )

  if (userId === undefined) return <div aria-busy="true" aria-label="loading" className="mx-auto mt-6 h-40 max-w-[390px] rounded-card bg-track" />
  if (!session) return <SignIn auth={client!.auth} />
  // keyed so one account's rows can never linger into the next
  return <div key={session.userId} className="contents">{children(session)}</div>
}
