import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRole } from '../context/RoleContext.jsx'
import { useClients } from '../context/ClientsContext.jsx'
import { slugify } from '../utils/slugify.js'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setRole, getAdminPassword } = useRole()
  const { clients, setActiveClientId } = useClients()

  const [section, setSection] = useState(null)
  const [adminPwd, setAdminPwd] = useState('')
  const [adminErr, setAdminErr] = useState('')
  const [pinVal, setPinVal] = useState('')
  const [pinErr, setPinErr] = useState('')

  function handleAdmin() {
    setAdminPwd('')
    setAdminErr('')
    setSection('admin')
  }

  function handleAdminSubmit() {
    if (adminPwd === getAdminPassword()) {
      setRole('admin')
      navigate('/admin', { replace: true })
    } else {
      setAdminErr('Wrong password')
    }
  }

  function handleClientSelect() {
    setPinVal('')
    setPinErr('')
    setSection('client')
  }

  function handleClientPinSubmit(client) {
    if (pinVal === client.pin) {
      setActiveClientId(client.id)
      setRole('client')
      navigate(`/dashboard/${slugify(client.name)}`, { replace: true })
    } else {
      setPinErr('Invalid pin code')
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__logo">
          <span className="login-card__dot" />
          VoiceIQ
        </div>
        <h1 className="login-card__title">Welcome</h1>
        <p className="login-card__sub">Choose your role to continue</p>

        <div className="login-card__actions">
          <button className="login-btn login-btn--admin" onClick={section === 'admin' ? handleAdminSubmit : handleAdmin}>
            <span className="login-btn__icon">⚙</span>
            <span className="login-btn__label">Admin</span>
            <span className="login-btn__desc">
              {section === 'admin' ? 'Enter password to continue' : 'Manage clients &amp; credentials'}
            </span>
          </button>

          {section === 'admin' && (
            <div style={{ padding: '0 var(--space-2)' }}>
              <input className="input" type="password" placeholder="Enter admin password"
                value={adminPwd} onChange={e => { setAdminPwd(e.target.value); setAdminErr('') }}
                autoFocus onKeyDown={e => e.key === 'Enter' && handleAdminSubmit()} />
              {adminErr && <div className="error-banner" style={{ fontSize: '0.78rem', marginTop: 6 }}>{adminErr}</div>}
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
                onClick={handleAdminSubmit} disabled={!adminPwd.trim()}>
                Access Admin Panel
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setSection(null)}
                style={{ marginTop: 'var(--space-1)', width: '100%' }}>
                ← Back
              </button>
            </div>
          )}

          <div style={{ height: 12 }} />

          <button className="login-btn login-btn--client" onClick={handleClientSelect}>
            <span className="login-btn__icon">▦</span>
            <span className="login-btn__label">Client</span>
            <span className="login-btn__desc">
              {section === 'client' ? 'Select your account below' : 'Access your call dashboard'}
            </span>
          </button>

          {section === 'client' && (
            <div style={{ padding: '0 var(--space-2)' }}>
              {clients.length === 0 ? (
                <p style={{ fontSize: '0.82rem', color: 'var(--c-text-3)', textAlign: 'center', padding: 'var(--space-3) 0' }}>
                  No clients available — contact admin
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {clients.map(c => (
                    <ClientItem key={c.id} client={c}
                      pinVal={pinVal} setPinVal={setPinVal}
                      pinErr={pinErr} setPinErr={setPinErr}
                      onLogin={() => handleClientPinSubmit(c)} />
                  ))}
                </div>
              )}
              <button className="btn btn-ghost btn-sm" onClick={() => setSection(null)}
                style={{ marginTop: 'var(--space-1)', width: '100%' }}>
                ← Back
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ClientItem({ client, pinVal, setPinVal, pinErr, setPinErr, onLogin }) {
  const [open, setOpen] = useState(false)

  function handleOpen() {
    setOpen(true)
    setPinVal('')
    setPinErr('')
  }

  if (open) {
    return (
      <div style={{ background: 'var(--c-bg-2)', borderRadius: 'var(--radius-md)', padding: 'var(--space-2)' }}>
        <p style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}>{client.name}</p>
        <input className="input" type="password" placeholder="Enter your pin code"
          value={pinVal} onChange={e => { setPinVal(e.target.value); setPinErr('') }}
          autoFocus onKeyDown={e => e.key === 'Enter' && onLogin()} />
        {pinErr && <div className="error-banner" style={{ fontSize: '0.78rem', marginTop: 6 }}>{pinErr}</div>}
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
          <button className="btn btn-primary btn-sm" onClick={onLogin} disabled={!pinVal.trim()}>Access Dashboard</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button>
        </div>
      </div>
    )
  }

  return (
    <button className="login-btn login-btn--client" style={{ border: '1px solid var(--c-border)', padding: 'var(--space-1) var(--space-2)' }} onClick={handleOpen}>
      <span className="login-btn__label" style={{ fontSize: '0.85rem' }}>{client.name}</span>
      <span className="login-btn__desc">Click to enter your pin</span>
    </button>
  )
}
