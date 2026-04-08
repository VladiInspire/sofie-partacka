'use client'

import { useState, useEffect } from 'react'
import ApiKeySetup from '@/components/ApiKeySetup'
import Chat from '@/components/Chat'

export default function Home() {
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const stored = localStorage.getItem('anthropic_api_key')
    if (stored) setApiKey(stored)
  }, [])

  const handleKeySet = (key: string) => {
    localStorage.setItem('anthropic_api_key', key)
    setApiKey(key)
  }

  const handleKeyReset = () => {
    localStorage.removeItem('anthropic_api_key')
    setApiKey(null)
  }

  if (!mounted) return null

  return (
    <main style={{ height: '100dvh', display: 'flex', flexDirection: 'column' }}>
      {!apiKey ? (
        <ApiKeySetup onKeySet={handleKeySet} />
      ) : (
        <Chat apiKey={apiKey} onReset={handleKeyReset} />
      )}
    </main>
  )
}
