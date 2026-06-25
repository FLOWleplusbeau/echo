import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { authClient } from '#/lib/auth-client'

export const Route = createFileRoute('/login')({ component: Login })

function Login() {
  const navigate = useNavigate()
  const [flow, setFlow] = useState<'signIn' | 'signUp'>('signIn')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (flow === 'signUp') {
        const res = await authClient.signUp.email({
          email,
          password,
          name: name.trim() || email.split('@')[0],
        })
        if (res.error) throw new Error(res.error.message)
      } else {
        const res = await authClient.signIn.email({ email, password })
        if (res.error) throw new Error(res.error.message)
      }
      navigate({ to: '/app/me' })
    } catch (err) {
      setError(
        (err as Error).message ||
          (flow === 'signIn'
            ? 'Could not sign in. Check your email and password.'
            : 'Could not sign up. The email may already be in use.'),
      )
    } finally {
      setBusy(false)
    }
  }

  const inputCls =
    'mt-1.5 w-full rounded bg-rail px-3 py-2.5 text-normal placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-blurple'
  const labelCls =
    'text-xs font-bold tracking-wide text-muted uppercase'

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#1a1b1e] p-4">
      <div className="w-full max-w-md rounded-lg bg-chat p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mb-2 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-blurple text-3xl font-bold text-white">
            E
          </div>
          <h1 className="text-2xl font-bold text-strong">
            {flow === 'signIn' ? 'Welcome back!' : 'Create an account'}
          </h1>
          <p className="text-muted">
            {flow === 'signIn'
              ? "We're so excited to see you again!"
              : 'Join Echo and start chatting.'}
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {flow === 'signUp' && (
            <div>
              <label className={labelCls}>Display name</label>
              <input
                className={inputCls}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ada"
              />
            </div>
          )}
          <div>
            <label className={labelCls}>Email</label>
            <input
              type="email"
              required
              className={inputCls}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div>
            <label className={labelCls}>Password</label>
            <input
              type="password"
              required
              className={inputCls}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={flow === 'signIn' ? 'current-password' : 'new-password'}
            />
          </div>
          {error && <p className="text-sm text-dnd">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded bg-blurple py-2.5 font-medium text-white hover:bg-blurple-hover disabled:opacity-50"
          >
            {busy ? '…' : flow === 'signIn' ? 'Log In' : 'Continue'}
          </button>
        </form>

        <button
          onClick={() => {
            setError(null)
            setFlow(flow === 'signIn' ? 'signUp' : 'signIn')
          }}
          className="mt-4 text-sm text-link hover:underline"
        >
          {flow === 'signIn'
            ? 'Need an account? Register'
            : 'Already have an account? Log In'}
        </button>
      </div>
    </div>
  )
}
