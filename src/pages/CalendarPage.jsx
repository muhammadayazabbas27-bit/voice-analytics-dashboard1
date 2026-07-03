import { useState, useEffect } from 'react'
import ConfirmModal from '../components/ConfirmModal.jsx'

const STORAGE_KEY = 'voice-analytics-calendars'

function loadCalendars() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveCalendars(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export default function CalendarPage() {
  const [calendars, setCalendars] = useState(loadCalendars)
  const [showModal, setShowModal] = useState(false)
  const [showConnected, setShowConnected] = useState(false)
  const [draftUrl, setDraftUrl] = useState('')
  const [draftLabel, setDraftLabel] = useState('')
  const [expandedIdx, setExpandedIdx] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  useEffect(() => {
    if (calendars.length === 0) setShowModal(true)
  }, [calendars.length])

  function handleAdd(e) {
    e?.preventDefault()
    if (!draftUrl.trim()) return
    const entry = {
      id: Date.now().toString(),
      url: draftUrl.trim(),
      label: draftLabel.trim() || `Calendar ${calendars.length + 1}`,
    }
    const next = [...calendars, entry]
    setCalendars(next)
    saveCalendars(next)
    setDraftUrl('')
    setDraftLabel('')
    setShowConnected(true)
    setTimeout(() => {
      setShowConnected(false)
      setShowModal(false)
    }, 1000)
  }

  function handleRemove(id) {
    setConfirmDelete(id)
  }

  function confirmRemove() {
    if (!confirmDelete) return
    const next = calendars.filter((c) => c.id !== confirmDelete)
    setCalendars(next)
    saveCalendars(next)
    setConfirmDelete(null)
  }

  function closeModal() {
    if (calendars.length > 0) setShowModal(false)
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Calendar</h1>
          <p className="page-header__subtitle">
            Embed your Calendly or any scheduling tool
          </p>
        </div>
        {calendars.length > 0 && (
          <div className="page-header__actions">
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              + Add More Calendar
            </button>
          </div>
        )}
      </div>

      {calendars.length === 0 && (
        <div className="iframe-wrap">
          <div className="iframe-setup">
            <div style={{ fontSize: '2.5rem', opacity: 0.3 }}>⊟</div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--c-text-2)' }}>
              No calendar configured
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--c-text-3)', maxWidth: 300 }}>
              Enter a Calendly or Cal.com embed URL to display your booking calendar here.
            </div>
          </div>
        </div>
      )}

      {calendars.length > 0 && (
        <div className="cal-grid">
          {calendars.map((cal, i) => (
            <div key={cal.id} className="cal-card">
              <div className="cal-card__bar">
                <span className="cal-card__label">{cal.label}</span>
                <div className="cal-card__actions">
                  <button
                    className="cal-card__action"
                    onClick={() => setExpandedIdx(i)}
                    title="Expand"
                    aria-label="Expand calendar"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="15 3 21 3 21 9" />
                      <polyline points="9 21 3 21 3 15" />
                      <line x1="21" y1="3" x2="14" y2="10" />
                      <line x1="3" y1="21" x2="10" y2="14" />
                    </svg>
                  </button>
                  <button
                    className="cal-card__action cal-card__action--remove"
                    onClick={() => handleRemove(cal.id)}
                    title="Remove"
                    aria-label="Remove calendar"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="cal-card__iframe" onClick={() => setExpandedIdx(i)}>
                <iframe
                  src={cal.url}
                  title={cal.label}
                  sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                  allow="camera; microphone; fullscreen"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="cal-overlay" onClick={closeModal}>
          <div className="cal-modal" onClick={(e) => e.stopPropagation()}>
            <button className="cal-modal__close" onClick={closeModal} aria-label="Close modal">
              ✕
            </button>
            <div className="cal-modal__icon">📅</div>
            <h2 className="cal-modal__title">
              {calendars.length === 0 ? 'Connect Your Calendar' : 'Add Another Calendar'}
            </h2>
            <p className="cal-modal__desc">
              Paste the embed / iframe src URL from Calendly, Cal.com, or any scheduling tool.
            </p>
            <form onSubmit={handleAdd} className="cal-modal__form">
              <input
                className="input"
                type="url"
                placeholder="https://calendly.com/your-link/embed"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                autoFocus
                aria-label="Calendar embed URL"
              />
              <input
                className="input"
                type="text"
                placeholder="Label (e.g. Sales Calendar)"
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                aria-label="Calendar label"
              />
              <button type="submit" className="btn btn-primary cal-modal__submit">
                Connect
              </button>
            </form>
          </div>
        </div>
      )}

      {showConnected && (
        <div className="cal-overlay cal-overlay--brief">
          <div className="cal-connected">
            <svg className="checkmark-circle" viewBox="0 0 52 52">
              <circle className="checkmark-circle-bg" cx="26" cy="26" r="24" fill="none" />
              <path className="checkmark-check" d="M14 27l7 7 16-16" fill="none" />
            </svg>
            <span className="cal-connected__text">Connected</span>
          </div>
        </div>
      )}

      {confirmDelete !== null && (
        <ConfirmModal
          title="Remove Calendar"
          message={`Are you sure you want to remove "${calendars.find((c) => c.id === confirmDelete)?.label || 'this calendar'}"?`}
          onConfirm={confirmRemove}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {expandedIdx !== null && calendars[expandedIdx] && (
        <div className="cal-overlay cal-overlay--dark" onClick={() => setExpandedIdx(null)}>
          <div className="cal-expand" onClick={(e) => e.stopPropagation()}>
            <div className="cal-expand__bar">
              <span>{calendars[expandedIdx].label}</span>
              <button
                className="cal-expand__close"
                onClick={() => setExpandedIdx(null)}
                aria-label="Close expanded view"
              >
                ✕
              </button>
            </div>
            <iframe
              src={calendars[expandedIdx].url}
              title={calendars[expandedIdx].label}
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
              allow="camera; microphone; fullscreen"
            />
          </div>
        </div>
      )}
    </>
  )
}
