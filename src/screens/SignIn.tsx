import type { SupabaseClient } from '@supabase/supabase-js'
import { useState } from 'react'
import { ArtCard } from '../components/ArtCard'

const field = 'h-14 w-full rounded-full bg-glassdark px-5 text-[16px] text-white placeholder:text-ink2'

export function SignIn({ auth }: { auth: SupabaseClient['auth'] }) {
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function submit() {
    setBusy(true)
    setMessage('')
    try {
      const credentials = { email: email.trim(), password }
      const { data, error } = creating ? await auth.signUp(credentials) : await auth.signInWithPassword(credentials)
      if (error) setMessage(error.message.toLowerCase())
      else if (!data.session) setMessage('check your email to confirm the account, then sign in.')
    } catch {
      setMessage('couldn’t reach the server. check your connection and try again.')
    }
    setBusy(false)
  }

  return (
    <div className="mx-auto flex h-dvh max-w-[430px] flex-col overflow-y-auto">
      <ArtCard slot={0} full>
        <div className="flex-1" />
        <p className="text-eyebrow text-white/90">dusk · calorie tracker</p>
        <h1 className="mt-2 text-headline">{creating ? 'make your account' : 'welcome back'}</h1>
        <form className="mt-6 flex flex-col gap-2.5" onSubmit={(e) => { e.preventDefault(); void submit() }}>
          <input className={field} type="email" required autoComplete="email" aria-label="email" placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={field} type="password" required minLength={creating ? 8 : undefined} autoComplete={creating ? 'new-password' : 'current-password'}
            aria-label="password" placeholder={creating ? 'password, 8 or more characters' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} />
          {message && <p role="alert" className="rounded-card bg-glassdark px-4 py-3 text-small">{message}</p>}
          <button type="submit" disabled={busy} className="btn-primary mt-1.5">{busy ? 'one moment…' : creating ? 'create account' : 'sign in'}</button>
        </form>
        <button type="button" className="min-h-11 pt-2 text-small font-semibold" onClick={() => { setCreating(!creating); setMessage('') }}>
          {creating ? 'i already have an account' : 'new here? create an account'}
        </button>
      </ArtCard>
    </div>
  )
}
