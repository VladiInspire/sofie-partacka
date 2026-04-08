'use client'

import { useState } from 'react'

interface Props {
  onKeySet: (key: string) => void
}

export default function ApiKeySetup({ onKeySet }: Props) {
  const [key, setKey] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = key.trim()
    if (!trimmed.startsWith('sk-ant-')) {
      setError('Klíč musí začínat "sk-ant-". Zkontroluj, že jsi ho zkopírovala celý.')
      return
    }
    setLoading(true)
    setError('')
    onKeySet(trimmed)
  }

  return (
    <div style={{
      minHeight: '100dvh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      background: 'var(--bg)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '480px',
        background: 'white',
        borderRadius: '24px',
        padding: '48px 40px',
        boxShadow: '0 8px 40px rgba(185,58,157,0.12)',
        border: '1px solid var(--border)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '72px',
            height: '72px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #b93a9d, #9a2e83)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            fontSize: '32px',
          }}>
            ✨
          </div>
          <h1 style={{
            fontSize: '26px',
            fontWeight: '700',
            color: 'var(--brand)',
            marginBottom: '8px',
          }}>
            Ahoj! Jsem Sofie Parťačka
          </h1>
          <p style={{
            color: 'var(--text-muted)',
            fontSize: '15px',
            lineHeight: '1.6',
          }}>
            Tvoje AI asistentka pro program <strong style={{ color: 'var(--text)' }}>Funnel.in(ovace)</strong>
            <br />od Vladi Vavrouškové
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '24px' }}>
            <label style={{
              display: 'block',
              fontWeight: '600',
              fontSize: '15px',
              color: 'var(--text)',
              marginBottom: '10px',
            }}>
              Tvůj Anthropic API klíč
            </label>
            <input
              type="password"
              value={key}
              onChange={e => { setKey(e.target.value); setError('') }}
              placeholder="sk-ant-api03-..."
              autoComplete="off"
              style={{
                width: '100%',
                padding: '14px 18px',
                fontSize: '16px',
                borderRadius: '12px',
                border: error ? '2px solid #e53e3e' : '2px solid var(--border)',
                outline: 'none',
                transition: 'border-color 0.2s',
                background: 'var(--bg)',
              }}
              onFocus={e => {
                if (!error) e.target.style.borderColor = 'var(--brand)'
              }}
              onBlur={e => {
                if (!error) e.target.style.borderColor = 'var(--border)'
              }}
            />
            {error && (
              <p style={{ color: '#e53e3e', fontSize: '13px', marginTop: '8px' }}>
                {error}
              </p>
            )}
            <p style={{
              color: 'var(--text-muted)',
              fontSize: '13px',
              marginTop: '10px',
              lineHeight: '1.5',
            }}>
              Klíč se uloží jen v tvém prohlížeči (localStorage) a nikam se neposílá kromě Anthropic API.
              Najdeš ho na <strong>console.anthropic.com</strong>.
            </p>
          </div>

          <button
            type="submit"
            disabled={!key.trim() || loading}
            style={{
              width: '100%',
              padding: '16px',
              fontSize: '16px',
              fontWeight: '700',
              color: 'white',
              background: !key.trim() || loading
                ? '#d4a8cc'
                : 'linear-gradient(135deg, #b93a9d, #9a2e83)',
              border: 'none',
              borderRadius: '12px',
              cursor: !key.trim() || loading ? 'not-allowed' : 'pointer',
              transition: 'opacity 0.2s, transform 0.1s',
              letterSpacing: '0.3px',
            }}
            onMouseEnter={e => {
              if (key.trim() && !loading)
                (e.target as HTMLButtonElement).style.transform = 'translateY(-1px)'
            }}
            onMouseLeave={e => {
              (e.target as HTMLButtonElement).style.transform = 'translateY(0)'
            }}
          >
            {loading ? 'Spouštím Sofii...' : 'Jdeme na to!'}
          </button>
        </form>
      </div>
    </div>
  )
}
