'use client'

import { useState, useEffect, useRef, useCallback } from 'react'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface Props {
  apiKey: string
  onReset: () => void
}

export default function Chat({ apiKey, onReset }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const hasGreeted = useRef(false)

  const sendMessage = useCallback(async (userMessage: string, history: Message[]) => {
    setLoading(true)
    setStreaming(true)
    setError('')

    const updatedHistory: Message[] = userMessage
      ? [...history, { role: 'user', content: userMessage }]
      : history

    if (userMessage) {
      setMessages(updatedHistory)
    }

    setMessages(prev => [...prev, { role: 'assistant', content: '' }])

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({ messages: updatedHistory }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || `Chyba ${res.status}`)
      }

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) throw new Error('Stream není dostupný')

      let fullText = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') continue
            let parsed: { delta?: string; error?: string }
            try {
              parsed = JSON.parse(data)
            } catch {
              continue
            }
            if (parsed.error) throw new Error(parsed.error)
            {
              if (parsed.delta) {
                fullText += parsed.delta
                setMessages(prev => {
                  const updated = [...prev]
                  updated[updated.length - 1] = { role: 'assistant', content: fullText }
                  return updated
                })
              }
            }
          }
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Neznámá chyba'
      setError(message)
      setMessages(prev => prev.slice(0, -1))
    } finally {
      setLoading(false)
      setStreaming(false)
    }
  }, [apiKey])

  useEffect(() => {
    if (!hasGreeted.current) {
      hasGreeted.current = true
      sendMessage('', [])
    }
  }, [sendMessage])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
    await sendMessage(text, messages)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px'
  }

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100dvh',
      background: 'var(--bg)',
    }}>
      {/* Header */}
      <header style={{
        background: 'linear-gradient(135deg, #b93a9d, #9a2e83)',
        padding: '16px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        boxShadow: '0 2px 16px rgba(185,58,157,0.25)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '22px',
            flexShrink: 0,
          }}>
            ✨
          </div>
          <div>
            <div style={{
              color: 'white',
              fontWeight: '700',
              fontSize: '18px',
              lineHeight: '1.2',
            }}>
              Sofie Parťačka
            </div>
            <div style={{
              color: 'rgba(255,255,255,0.8)',
              fontSize: '13px',
            }}>
              {streaming ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <TypingDots /> píše...
                </span>
              ) : (
                'AI asistentka · Funnel.in(ovace)'
              )}
            </div>
          </div>
        </div>
        <button
          onClick={() => {
            if (confirm('Opravdu chceš změnit API klíč? Konverzace se smaže.')) {
              onReset()
            }
          }}
          title="Změnit API klíč"
          style={{
            background: 'rgba(255,255,255,0.15)',
            border: '1px solid rgba(255,255,255,0.3)',
            color: 'white',
            borderRadius: '8px',
            padding: '8px 14px',
            fontSize: '13px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          Změnit klíč
        </button>
      </header>

      {/* Messages */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '24px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}>
        {messages.length === 0 && !loading && (
          <div style={{
            textAlign: 'center',
            color: 'var(--text-muted)',
            marginTop: '40px',
            fontSize: '15px',
          }}>
            Sofie se připravuje...
          </div>
        )}

        {messages.map((msg, i) => (
          <MessageBubble key={i} message={msg} isLast={i === messages.length - 1} streaming={streaming} />
        ))}

        {error && (
          <div style={{
            background: '#fff5f5',
            border: '1px solid #feb2b2',
            borderRadius: '12px',
            padding: '14px 18px',
            color: '#c53030',
            fontSize: '14px',
            maxWidth: '600px',
            margin: '0 auto',
          }}>
            <strong>Chyba:</strong> {error}
            {error.toLowerCase().includes('api') || error.includes('401') || error.includes('403') ? (
              <div style={{ marginTop: '6px', fontSize: '13px' }}>
                Zkontroluj, že je tvůj API klíč správný a má kredit.
              </div>
            ) : null}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{
        borderTop: '1px solid var(--border)',
        background: 'white',
        padding: '16px 20px',
        flexShrink: 0,
      }}>
        <form onSubmit={handleSubmit} style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'flex-end',
          maxWidth: '800px',
          margin: '0 auto',
        }}>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder="Napiš Sofii... (Enter = odeslat, Shift+Enter = nový řádek)"
            rows={1}
            disabled={loading}
            style={{
              flex: 1,
              padding: '14px 18px',
              fontSize: '16px',
              lineHeight: '1.5',
              borderRadius: '16px',
              border: '2px solid var(--border)',
              outline: 'none',
              resize: 'none',
              background: 'var(--bg)',
              color: 'var(--text)',
              transition: 'border-color 0.2s',
              overflow: 'hidden',
              minHeight: '52px',
              maxHeight: '200px',
            }}
            onFocus={e => { e.target.style.borderColor = 'var(--brand)' }}
            onBlur={e => { e.target.style.borderColor = 'var(--border)' }}
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '16px',
              border: 'none',
              background: !input.trim() || loading
                ? '#d4a8cc'
                : 'linear-gradient(135deg, #b93a9d, #9a2e83)',
              color: 'white',
              fontSize: '20px',
              cursor: !input.trim() || loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              transition: 'transform 0.1s',
            }}
            onMouseEnter={e => {
              if (input.trim() && !loading)
                (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.05)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'
            }}
          >
            {loading ? <LoadingSpinner /> : '↑'}
          </button>
        </form>
        <p style={{
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: '12px',
          marginTop: '10px',
        }}>
          Funnel.in(ovace) · Vladi Vavroušková
        </p>
      </div>
    </div>
  )
}

function MessageBubble({ message, isLast, streaming }: {
  message: Message
  isLast: boolean
  streaming: boolean
}) {
  const isUser = message.role === 'user'
  const isTyping = isLast && !isUser && streaming && message.content === ''

  return (
    <div style={{
      display: 'flex',
      justifyContent: isUser ? 'flex-end' : 'flex-start',
      maxWidth: '100%',
    }}>
      {!isUser && (
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #b93a9d, #9a2e83)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '16px',
          flexShrink: 0,
          alignSelf: 'flex-end',
          marginRight: '10px',
          marginBottom: '2px',
        }}>
          ✨
        </div>
      )}
      <div style={{
        maxWidth: 'min(680px, 85%)',
        padding: '14px 18px',
        borderRadius: isUser ? '20px 20px 6px 20px' : '20px 20px 20px 6px',
        background: isUser
          ? 'linear-gradient(135deg, #b93a9d, #9a2e83)'
          : 'white',
        color: isUser ? 'white' : 'var(--text)',
        fontSize: '16px',
        lineHeight: '1.65',
        boxShadow: isUser
          ? '0 2px 12px rgba(185,58,157,0.25)'
          : '0 2px 12px rgba(0,0,0,0.06)',
        border: isUser ? 'none' : '1px solid var(--border)',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}>
        {isTyping ? (
          <TypingDots />
        ) : (
          <FormattedText text={message.content} isUser={isUser} />
        )}
      </div>
    </div>
  )
}

function FormattedText({ text, isUser }: { text: string; isUser: boolean }) {
  if (!text) return null

  const lines = text.split('\n')
  return (
    <>
      {lines.map((line, i) => {
        // Bold text **...**
        const parts = line.split(/(\*\*[^*]+\*\*)/)
        return (
          <span key={i}>
            {parts.map((part, j) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={j}>{part.slice(2, -2)}</strong>
              }
              return <span key={j}>{part}</span>
            })}
            {i < lines.length - 1 && <br />}
          </span>
        )
      })}
    </>
  )
}

function TypingDots() {
  return (
    <span style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
      {[0, 1, 2].map(i => (
        <span
          key={i}
          style={{
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            background: 'var(--brand)',
            animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
          }}
        />
      ))}
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-6px); opacity: 1; }
        }
      `}</style>
    </span>
  )
}

function LoadingSpinner() {
  return (
    <span style={{
      width: '18px',
      height: '18px',
      border: '2px solid rgba(255,255,255,0.4)',
      borderTopColor: 'white',
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
      display: 'inline-block',
    }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </span>
  )
}
