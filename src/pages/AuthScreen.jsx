import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { Sparkles } from 'lucide-react'

export default function AuthScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('sign-in')
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setStatus(null)
    const fn = mode === 'sign-in' ? supabase.auth.signInWithPassword({ email, password }) : supabase.auth.signUp({ email, password })
    const { error } = await fn
    setLoading(false)
    if (error) setStatus(error.message)
    else if (mode === 'sign-up') setStatus('Cek email untuk konfirmasi akun.')
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4" style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-sm">
        {/* Brand tile */}
        <div className="mb-6 flex items-center gap-3">
          <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-[1rem]" style={{ background: 'var(--fg)', color: 'var(--bg)' }}>
            <span className="dot-pattern absolute inset-0 opacity-50" style={{ '--dot': 'var(--bg)' }} />
            <span className="relative text-xl font-bold leading-none">m</span>
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--fg)' }}>monote</h1>
            <p className="text-[10px] uppercase tracking-[0.28em]" style={{ color: 'var(--muted)' }}>write · think · keep</p>
          </div>
        </div>

        <div className="panel p-5 md:p-6">
          <div className="mb-5 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full" style={{ background: 'var(--accent)', color: '#fff' }}>
              <Sparkles size={14} />
            </span>
            <p className="text-sm font-semibold" style={{ color: 'var(--fg)' }}>
              {mode === 'sign-in' ? 'Masuk ke akunmu' : 'Buat akun baru'}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--muted)' }}>Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="kamu@email.com"
              className="field-box mb-4"
            />

            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--muted)' }}>Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="field-box mb-4"
            />

            {status && (
              <p className="mb-4 rounded-xl px-3 py-2 text-xs" style={{ background: 'var(--panel-2)', color: 'var(--muted)' }}>{status}</p>
            )}

            <button type="submit" disabled={loading} className="pill-invert w-full py-3">
              {loading ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
            className="mt-5 w-full text-center text-xs underline underline-offset-4"
            style={{ color: 'var(--muted)' }}
          >
            {mode === 'sign-in' ? 'Belum punya akun? Sign up' : 'Sudah punya akun? Sign in'}
          </button>
        </div>
      </div>
    </div>
  )
}
