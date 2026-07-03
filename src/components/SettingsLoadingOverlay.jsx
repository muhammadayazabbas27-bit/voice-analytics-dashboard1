import { useState, useEffect } from 'react'

export default function SettingsLoadingOverlay({ status, provider, errorMsg, onDone }) {
  const [phase, setPhase] = useState('connecting') // connecting | connected | fading
  const [show, setShow] = useState(true)

  useEffect(() => {
    if (status === 'testing') {
      setPhase('connecting')
    } else if (status === 'ok') {
      setPhase('connected')
      const t1 = setTimeout(() => setPhase('fading'), 1200)
      const t2 = setTimeout(() => { setShow(false); if (onDone) onDone() }, 1900)
      return () => { clearTimeout(t1); clearTimeout(t2) }
    }
  }, [status])

  if (!show) return null

  return (
    <div className={`settings-overlay ${phase === 'fading' ? 'settings-overlay--fade' : ''}`}>
      <div className="settings-overlay__box">
        {phase === 'connecting' && (
          <>
            <div className="spinner-ring" />
            <div className="settings-overlay__text">Connecting to {provider}...</div>
          </>
        )}
        {phase === 'connected' && (
          <>
            <div className="checkmark-circle">
              <svg viewBox="0 0 52 52" className="checkmark-svg">
                <circle className="checkmark-circle-bg" cx="26" cy="26" r="24" fill="none" />
                <path className="checkmark-check" d="M14 27l7 7 16-16" fill="none" />
              </svg>
            </div>
            <div className="settings-overlay__text settings-overlay__text--success">
              Connected!
            </div>
          </>
        )}
        {status === 'err' && (
          <>
            <div className="error-icon">✕</div>
            <div className="settings-overlay__text settings-overlay__text--err">
              Connection failed
            </div>
            {errorMsg && <div className="settings-overlay__err-detail">{errorMsg}</div>}
            <button className="btn btn-primary btn-sm" onClick={() => { setShow(false); if (onDone) onDone() }}
              style={{ marginTop: 'var(--space-3)' }}>
              Dismiss
            </button>
          </>
        )}
      </div>
    </div>
  )
}
