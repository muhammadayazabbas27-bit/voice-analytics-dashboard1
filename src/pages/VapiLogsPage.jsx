import { useState, useEffect, useRef } from 'react'
import { useCredentials } from '../context/CredentialsContext.jsx'
import { useClients } from '../context/ClientsContext.jsx'
import { fetchVapiCalls, transformVapiCall, fetchVapiChats, transformVapiChat } from '../services/vapiService.js'
import { formatTranscript } from '../utils/transcriptFormatter.js'

function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
}

function fmtDur(s) {
  if (s == null) return '—'
  const m = Math.floor(s / 60), sec = Math.round(s % 60)
  return `${m}m ${sec}s`
}

function fmtCost(c) {
  if (c == null) return '—'
  return `$${Number(c).toFixed(4)}`
}

function statusLabel(status) {
  const map = {
    ended: 'Ended',
    completed: 'Completed',
    failed: 'Failed',
    error: 'Error',
    'in-progress': 'In Progress',
    queued: 'Queued',
  }
  return map[status] ?? status ?? '—'
}

function statusClass(status) {
  if (status === 'ended' || status === 'completed') return 'badge-ended'
  if (status === 'failed' || status === 'error') return 'badge-failed'
  return 'badge-pending'
}

function VapiCallCard({ call }) {
  const [expanded, setExpanded] = useState(false)
  const turns = formatTranscript(call.transcript)

  return (
    <div className="vapi-call-card">
      <div className="vapi-call-card__header" onClick={() => setExpanded(!expanded)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') setExpanded(!expanded) }}>
        <div className="vapi-call-card__meta">
          <span className="vapi-call-card__phone">{call.phoneNumber || 'Unknown'}</span>
          <span className={`badge ${statusClass(call.status)}`}>{statusLabel(call.status)}</span>
        </div>
        <div className="vapi-call-card__info">
          <span>{fmtDate(call.startedAt)}</span>
          <span>{fmtDur(call.durationSeconds)}</span>
          <span>{fmtCost(call.cost)}</span>
        </div>
        <span className="vapi-call-card__chevron" style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
          ▼
        </span>
      </div>

      {expanded && (
        <div className="vapi-call-card__body">
          <div className="vapi-call-card__details">
            <div className="meta-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
              <MetaItem label="Call ID" value={call.id} />
              <MetaItem label="Assistant ID" value={call.assistantId || '—'} />
              <MetaItem label="End Reason" value={call.endedReason || '—'} />
            </div>
          </div>

          {call.recordingUrl && (
            <div className="vapi-call-card__section">
              <div className="vapi-call-card__section-title">Recording</div>
              <audio
                controls
                src={call.recordingUrl}
                style={{ width: '100%', borderRadius: 'var(--radius-sm)' }}
              />
            </div>
          )}

          <div className="vapi-call-card__section">
            <div className="vapi-call-card__section-title">
              Conversation {turns.length > 0 ? `(${turns.length} messages)` : ''}
            </div>
            {turns.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--c-text-3)' }}>
                No transcript available.
              </p>
            ) : (
              <div className="transcript-wrap">
                {turns.map((turn, i) => (
                  <div key={i} className={`turn turn--${turn.role}`}>
                    <span className="turn__role">{turn.role}</span>
                    <div className="turn__bubble">{turn.content}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function VapiChatCard({ chat }) {
  const [expanded, setExpanded] = useState(false)
  const messages = chat.messages || []

  return (
    <div className="vapi-call-card">
      <div className="vapi-call-card__header" onClick={() => setExpanded(!expanded)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') setExpanded(!expanded) }}>
        <div className="vapi-call-card__meta">
          <span className="vapi-call-card__phone">{chat._assistantName || 'Chat'}</span>
          <span className={`badge badge-ended`}>Chat</span>
        </div>
        <div className="vapi-call-card__info">
          <span>{fmtDate(chat.startedAt)}</span>
          <span>{chat.messageCount} msg{chat.messageCount !== 1 ? 's' : ''}</span>
        </div>
        <span className="vapi-call-card__chevron" style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
          ▼
        </span>
      </div>

      {expanded && (
        <div className="vapi-call-card__body">
          <div className="vapi-call-card__details">
            <div className="meta-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <MetaItem label="Chat ID" value={chat.id} />
              <MetaItem label="Assistant ID" value={chat.assistantId || '—'} />
            </div>
          </div>

          <div className="vapi-call-card__section">
            <div className="vapi-call-card__section-title">
              Messages {messages.length > 0 ? `(${messages.length})` : ''}
            </div>
            {messages.length === 0 ? (
              <p style={{ fontSize: '0.82rem', color: 'var(--c-text-3)' }}>
                No messages available.
              </p>
            ) : (
              <div className="transcript-wrap">
                {messages.map((msg, i) => {
                  const role = msg.role === 'assistant' || msg.role === 'agent' ? 'agent' : 'user'
                  return (
                    <div key={i} className={`turn turn--${role}`}>
                      <span className="turn__role">{msg.role}</span>
                      <div className="turn__bubble">{msg.content}</div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function MetaItem({ label, value }) {
  return (
    <div className="meta-item">
      <span className="meta-item__key">{label}</span>
      <span className="meta-item__val">{value}</span>
    </div>
  )
}

export default function VapiLogsPage() {
  const { activeClient } = useClients()
  const { credentials } = useCredentials()

  const isClientMode = !!activeClient
  const vapiPrivateKey = isClientMode ? (activeClient.vapi?.privateKey || '') : (credentials.vapi?.privateKey || '')
  const vapiAssistantId = isClientMode ? (activeClient.vapi?.assistantId || '') : ''
  const vapiEnabled = isClientMode ? !!(activeClient.vapi?.privateKey && (activeClient.vapi?.assistants?.length || activeClient.vapi?.assistantId)) : (credentials.vapi?.enabled || false)

  const assistants = isClientMode
    ? (activeClient.vapi?.assistants?.length ? activeClient.vapi.assistants : (vapiAssistantId ? [{ id: vapiAssistantId, name: activeClient.name }] : []))
    : (credentials.vapi?.assistants || [])

  const [tab, setTab] = useState('calls')
  const [calls, setCalls] = useState([])
  const [chats, setChats] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [filterAsst, setFilterAsst] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    const validAssts = assistants.filter((a) => a.id?.trim())

    if (!vapiPrivateKey || validAssts.length === 0 || !vapiEnabled) {
      setError(isClientMode ? 'Client VAPI credentials not configured' : 'VAPI credentials not configured. Go to Settings to set them up.')
      setCalls([])
      setChats([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    ;(async () => {
      const errors = []
      let gotData = false
      try {
        if (tab === 'calls') {
          const allCalls = []
          for (const asst of validAssts) {
            try {
              const raw = await fetchVapiCalls(vapiPrivateKey, asst.id, { limit: 50 })
              const transformed = raw.map((c) => ({
                ...transformVapiCall(c),
                _assistantName: asst.name || asst.id,
              }))
              allCalls.push(...transformed)
            } catch (asstErr) {
              errors.push(`${asst.name || asst.id}: ${asstErr.message}`)
            }
          }
          allCalls.sort((a, b) => new Date(b.startedAt || 0) - new Date(a.startedAt || 0))
          gotData = allCalls.length > 0
          if (mountedRef.current) setCalls(allCalls)
        } else {
          const allChats = []
          for (const asst of validAssts) {
            try {
              const raw = await fetchVapiChats(vapiPrivateKey, asst.id, { limit: 50 })
              const transformed = raw.map((c) => ({
                ...transformVapiChat(c),
                _assistantName: asst.name || asst.id,
              }))
              allChats.push(...transformed)
            } catch (asstErr) {
              errors.push(`${asst.name || asst.id}: ${asstErr.message}`)
            }
          }
          allChats.sort((a, b) => new Date(b.startedAt || 0) - new Date(a.startedAt || 0))
          gotData = allChats.length > 0
          if (mountedRef.current) setChats(allChats)
        }
      } catch (err) {
        gotData = false
        if (mountedRef.current) {
          const msg = err.message || ''
          const isCors = msg === 'Failed to fetch' || msg.includes('NetworkError')
          setError(isCors ? 'Cannot reach VAPI API — browser blocked the request (CORS). Error: ' + msg : msg || 'Failed to fetch VAPI data')
          if (tab === 'calls') setCalls([]); else setChats([])
        }
      } finally {
        if (mountedRef.current) {
          if (!gotData && errors.length > 0) {
            setError(errors.join(' | '))
          }
          setLoading(false)
        }
      }
    })()

    return () => { mountedRef.current = false }
  }, [vapiPrivateKey, vapiAssistantId, vapiEnabled, refreshKey, tab])

  const data = tab === 'calls' ? calls : chats

  const filtered = data.filter((item) => {
    const asstField = item._assistantName || item._agentName || ''
    if (filterAsst && asstField !== filterAsst) return false
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (item.id && item.id.toLowerCase().includes(q)) ||
      (item.status && item.status.toLowerCase().includes(q)) ||
      asstField.toLowerCase().includes(q)
    )
  })

  const grouped = {}
  for (const item of filtered) {
    const key = item._assistantName || item._agentName || 'Unknown'
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(item)
  }

  const totalItems = data.length
  const groupKeys = Object.keys(grouped)

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">VAPI Logs</h1>
          <p className="page-header__subtitle">
            {totalItems > 0
              ? `${filtered.length.toLocaleString()} ${tab} across ${groupKeys.length} assistant(s)`
              : `Browse ${tab} from VAPI`}
          </p>
        </div>
        <div className="page-header__actions">
          <button className="btn btn-secondary btn-sm" onClick={() => setRefreshKey(k => k + 1)} disabled={loading}>
            {loading ? '⟳ Fetching…' : '⟳ Refresh'}
          </button>
        </div>
      </div>

      {error && <div className="error-banner">⚠ {error}</div>}

      <div className="chip-group" style={{ marginBottom: 'var(--space-4)' }}>
        <span className={`chip ${tab === 'calls' ? 'active' : ''}`} onClick={() => setTab('calls')}>Calls</span>
        <span className={`chip ${tab === 'chats' ? 'active' : ''}`} onClick={() => setTab('chats')}>Chats</span>
      </div>

      <div className="filter-bar" style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        <div className="filter-bar__group" style={{ flex: 1, minWidth: 180 }}>
          <span className="filter-bar__label">Search</span>
          <div className="search-input-wrap">
            <span className="search-icon">⌕</span>
            <input type="text" className="input" placeholder={`Search ${tab}…`}
              value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        {assistants.length > 1 && (
          <div className="filter-bar__group" style={{ minWidth: 160 }}>
            <span className="filter-bar__label">Assistant</span>
            <select className="input" value={filterAsst} onChange={(e) => setFilterAsst(e.target.value)}
              style={{ minHeight: 38 }}>
              <option value="">All Assistants</option>
              {assistants.filter((a) => a.id?.trim()).map((a) => (
                <option key={a.id} value={a.name || a.id}>{a.name || a.id}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading && data.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 60, borderRadius: 'var(--radius-md)' }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">◎</div>
          <div className="empty-state__title">
            {search ? `No ${tab} match your search` : `No VAPI ${tab} found`}
          </div>
          <div className="empty-state__sub">
            {search
              ? 'Try a different search term.'
              : 'Your assistants may have no activity yet, or the API key may not have access.'}
          </div>
        </div>
      ) : (
        <>
          {Object.entries(grouped).map(([asstName, asstItems]) => (
            <div key={asstName} style={{ marginBottom: 'var(--space-3)' }}>
              <div className="assistant-group-header">
                <span className="assistant-group-dot" style={{ background: 'var(--c-blue)' }} />
                <strong>{asstName}</strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--c-text-3)', marginLeft: '0.5rem' }}>
                  {asstItems.length} {tab}
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {asstItems.map((item) =>
                  tab === 'calls' ? (
                    <VapiCallCard key={item.id} call={item} />
                  ) : (
                    <VapiChatCard key={item.id} chat={item} />
                  )
                )}
              </div>
            </div>
          ))}
        </>
      )}
    </>
  )
}
