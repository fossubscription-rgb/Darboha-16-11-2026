import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { loginWithPasswordApi } from '../api'
import { roleHome } from '../auth'
import { useAdmin } from '../AdminContext'
import { isSupabaseConfigured } from '../../lib/supabase'
import { BrandLogo } from '../../BrandLogo'

export function Gate() {
  const { session, setSession } = useAdmin()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (session) {
    return <Navigate to={roleHome(session.roleKey)} replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!isSupabaseConfigured()) {
      setError('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const next = await loginWithPasswordApi(password)
      if (!next) {
        setError('Incorrect password')
        return
      }
      setSession(next)
      navigate(roleHome(next.roleKey))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-gate">
      <form className="admin-gate-card" onSubmit={onSubmit}>
        <div className="admin-gate-brand">
          <BrandLogo
            className="admin-gate-logo"
            variant="light"
            alt=""
            width={72}
            height={84}
          />
          <h1 className="wordmark">Darboha Admin</h1>
        </div>
        <p className="sub">
          Password-only gate. Enter your role password — no username. Session is
          bound to that role (URL swap cannot skip auth).
        </p>
        <label htmlFor="admin-password">Password</label>
        <div className="admin-password-field">
          <input
            id="admin-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError(null)
            }}
            placeholder="••••••••"
            disabled={busy}
          />
          <button
            type="button"
            className="admin-password-toggle"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            aria-controls="admin-password"
            disabled={busy}
          >
            {showPassword ? (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
        {error && <p className="admin-error">{error}</p>}
        <button
          type="submit"
          className="admin-btn"
          style={{ width: '100%' }}
          disabled={busy}
        >
          {busy ? 'Checking…' : 'Enter'}
        </button>
        <p className="admin-hint">
          Ask the CEO for your role password. Passwords are not shown here.
        </p>
      </form>
    </div>
  )
}
