import type { SupabaseClient } from '@supabase/supabase-js'
import { useState } from 'react'

const field = 'h-14 w-full rounded-full bg-surface px-5 text-[16px] placeholder:text-ink3'

// Google's brand mark; lucide has no brand icons
function GoogleMark() {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

export function SignIn({ auth }: { auth: SupabaseClient['auth'] }) {
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  // Google sends a failed sign-in back as ?error_description=
  const [message, setMessage] = useState(() => new URLSearchParams(window.location.search).get('error_description')?.toLowerCase() ?? '')

  async function google() {
    setBusy(true)
    setMessage('')
    // success leaves the page, so only a failure comes back here
    const { error } = await auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + import.meta.env.BASE_URL } })
    if (error) {
      setMessage(error.message.toLowerCase())
      setBusy(false)
    }
  }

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
    <div className="mx-auto flex h-dvh max-w-[430px] flex-col overflow-y-auto overscroll-contain" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <main className="flex flex-1 flex-col px-6 pb-8">
        <p className="pt-4 font-serif text-subtitle italic">dusk</p>
        <div className="flex-1" />
        <h1 className="h-page">{creating ? 'Make your account' : 'Welcome back'}</h1>
        <button type="button" disabled={busy} onClick={() => void google()}
          className="mt-6 flex h-14 w-full shrink-0 items-center justify-center gap-3 rounded-full border border-line2 bg-surface text-row font-medium disabled:opacity-40">
          <GoogleMark />Continue with Google
        </button>
        <p className="label py-4 text-center">or with email</p>
        <form className="flex flex-col gap-2.5" onSubmit={(e) => { e.preventDefault(); void submit() }}>
          <input className={field} type="email" required autoComplete="email" aria-label="email" placeholder="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={field} type="password" required minLength={creating ? 8 : undefined} autoComplete={creating ? 'new-password' : 'current-password'}
            aria-label="password" placeholder={creating ? 'password, 8 or more characters' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} />
          {message && <p role="alert" className="rounded-card bg-surface px-4 py-3 text-small">{message}</p>}
          <button type="submit" disabled={busy} className="btn-primary mt-1.5">{busy ? 'One moment…' : creating ? 'Create account' : 'Sign in'}</button>
        </form>
        <button type="button" className="min-h-11 pt-2 text-small font-semibold" onClick={() => { setCreating(!creating); setMessage('') }}>
          {creating ? 'I already have an account' : 'New here? Create an account'}
        </button>
      </main>
    </div>
  )
}
