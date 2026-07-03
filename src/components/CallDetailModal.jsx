import { formatTranscript } from '../utils/transcriptFormatter.js'

/**
 * CallDetailModal — slide-in panel showing full call metadata + transcript.
 *
 * Props:
 *   call     NormalizedCall | null
 *   onClose  () => void
 */
export default function CallDetailModal({ call, onClose }) {
  if (!call) return null

  const turns = formatTranscript(call.transcript)

  const fmt = (iso) => {
    if (!iso) return '—'
    return new Date(iso).toLocaleString([], {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  const dur = (s) => {
    if (s == null) return '—'
    const m = Math.floor(s / 60)
    const sec = Math.round(s % 60)
    return `${m}m ${sec}s`
  }

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Call detail"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="modal-panel">
        {/* ── Header ── */}
        <div className="modal-header">
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem' }}>
              Call Detail
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--c-text-3)', marginTop: 2 }}>
              {call.id}
            </div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="modal-body">
          {/* ── Metadata ── */}
          <div className="modal-section">
            <div className="modal-section-title">Metadata</div>
            <div className="meta-grid">
              <MetaItem label="Provider"     value={call.provider?.toUpperCase()} />
              <MetaItem label="Status"       value={call.status ?? '—'} />
              <MetaItem label="Started"      value={fmt(call.startedAt)} />
              <MetaItem label="Ended"        value={fmt(call.endedAt)} />
              <MetaItem label="Duration"     value={dur(call.durationSeconds)} />
              <MetaItem label="Cost"         value={call.cost != null ? `$${Number(call.cost).toFixed(4)}` : '—'} />
              <MetaItem label="Phone"        value={call.phoneNumber ?? '—'} />
              <MetaItem label="End Reason"   value={call.endedReason ?? '—'} />
              {call.sentiment && <MetaItem label="Sentiment" value={call.sentiment} />}
            </div>
          </div>

          {/* ── Summary (Retell) ── */}
          {call.callSummary && (
            <div className="modal-section">
              <div className="modal-section-title">AI Summary</div>
              <p style={{ fontSize: '0.85rem', color: 'var(--c-text-2)', lineHeight: 1.65 }}>
                {call.callSummary}
              </p>
            </div>
          )}

          {/* ── Recording ── */}
          {call.recordingUrl && (
            <div className="modal-section">
              <div className="modal-section-title">Recording</div>
              <audio
                controls
                src={call.recordingUrl}
                style={{ width: '100%', borderRadius: 'var(--radius-sm)' }}
              />
            </div>
          )}

          {/* ── Transcript ── */}
          <div className="modal-section">
            <div className="modal-section-title">
              Transcript {turns.length > 0 ? `(${turns.length} turns)` : ''}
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
      </div>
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
