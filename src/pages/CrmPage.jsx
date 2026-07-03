import { useState, useEffect } from 'react'
import ConfirmModal from '../components/ConfirmModal.jsx'

const STORAGE_KEY = 'voice-analytics-crms'

function loadCrms() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveCrms(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export default function CrmPage() {
  const [crms, setCrms] = useState(loadCrms)
  const [showModal, setShowModal] = useState(false)
  const [showConnected, setShowConnected] = useState(false)
  const [draftUrl, setDraftUrl] = useState('')
  const [draftLabel, setDraftLabel] = useState('')
  const [expandedIdx, setExpandedIdx] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  useEffect(() => {
    if (crms.length === 0) setShowModal(true)
  }, [crms.length])

  function handleAdd(e) {
    e?.preventDefault()
    if (!draftUrl.trim()) return
    const entry = {
      id: Date.now().toString(),
      url: draftUrl.trim(),
      label: draftLabel.trim() || `CRM ${crms.length + 1}`,
    }
    const next = [...crms, entry]
    setCrms(next)
    saveCrms(next)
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
    const next = crms.filter((c) => c.id !== confirmDelete)
    setCrms(next)
    saveCrms(next)
    setConfirmDelete(null)
  }

  function closeModal() {
    if (crms.length > 0) setShowModal(false)
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">CRM</h1>
          <p className="page-header__subtitle">
            Embed GoHighLevel, HubSpot, or any CRM tool
          </p>
        </div>
        {crms.length > 0 && (
          <div className="page-header__actions">
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              + Add More CRM
            </button>
          </div>
        )}
      </div>

      {crms.length === 0 && (
        <div className="iframe-wrap">
          <div className="iframe-setup">
            <div style={{ fontSize: '2.5rem', opacity: 0.3 }}>⊞</div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--c-text-2)' }}>
              No CRM configured
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--c-text-3)', maxWidth: 300 }}>
              Enter the embed URL for your CRM (GoHighLevel, HubSpot, Pipedrive, etc.) above.
            </div>
          </div>
        </div>
      )}

      {crms.length > 0 && (
        <div className="cal-grid">
          {crms.map((crm, i) => (
            <div key={crm.id} className="cal-card">
              <div className="cal-card__bar">
                <span className="cal-card__label">{crm.label}</span>
                <div className="cal-card__actions">
                  <button
                    className="cal-card__action"
                    onClick={() => setExpandedIdx(i)}
                    title="Expand"
                    aria-label="Expand CRM"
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
                    onClick={() => handleRemove(crm.id)}
                    title="Remove"
                    aria-label="Remove CRM"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="cal-card__iframe" onClick={() => setExpandedIdx(i)}>
                <iframe
                  src={crm.url}
                  title={crm.label}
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
            <div className="cal-modal__icon">🔗</div>
            <h2 className="cal-modal__title">
              {crms.length === 0 ? 'Connect Your CRM' : 'Add Another CRM'}
            </h2>
            <p className="cal-modal__desc">
              Paste the iframe-compatible embed URL from your CRM provider.
            </p>
            <form onSubmit={handleAdd} className="cal-modal__form">
              <input
                className="input"
                type="url"
                placeholder="https://app.gohighlevel.com/…"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                autoFocus
                aria-label="CRM embed URL"
              />
              <input
                className="input"
                type="text"
                placeholder="Label (e.g. Sales CRM)"
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                aria-label="CRM label"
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
          title="Remove CRM"
          message={`Are you sure you want to remove "${crms.find((c) => c.id === confirmDelete)?.label || 'this CRM'}"?`}
          onConfirm={confirmRemove}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {expandedIdx !== null && crms[expandedIdx] && (
        <div className="cal-overlay cal-overlay--dark" onClick={() => setExpandedIdx(null)}>
          <div className="cal-expand" onClick={(e) => e.stopPropagation()}>
            <div className="cal-expand__bar">
              <span>{crms[expandedIdx].label}</span>
              <button
                className="cal-expand__close"
                onClick={() => setExpandedIdx(null)}
                aria-label="Close expanded view"
              >
                ✕
              </button>
            </div>
            <iframe
              src={crms[expandedIdx].url}
              title={crms[expandedIdx].label}
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
              allow="camera; microphone; fullscreen"
            />
          </div>
        </div>
      )}
    </>
  )
}
