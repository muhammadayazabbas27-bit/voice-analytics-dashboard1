import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation, useParams } from 'react-router-dom'
import { useRole } from '../context/RoleContext.jsx'
import { useClients } from '../context/ClientsContext.jsx'
import { slugify } from '../utils/slugify.js'

const NAV = [
  { key: 'dashboard',   label: 'Analytics',   icon: '▦' },
  { key: 'calls',       label: 'Call History', icon: '◎' },
  { key: 'vapi-logs',   label: 'VAPI Logs',   icon: '▶' },
  { key: 'retell-logs', label: 'Retell Logs', icon: '▣' },
  { key: 'calendar',    label: 'Calendar',    icon: '⊟' },
  { key: 'crm',         label: 'CRM',         icon: '⊞' },
]

export default function ClientLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { clientName } = useParams()
  const { clearRole } = useRole()
  const { activeClient, setActiveClientId } = useClients()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    if (activeClient && slugify(activeClient.name) !== clientName) {
      navigate(`/dashboard/${slugify(activeClient.name)}`, { replace: true })
    }
  }, [activeClient, clientName, navigate])

  function navPath(key) {
    const base = `/dashboard/${clientName}`
    return key === 'dashboard' ? base : `${base}/${key}`
  }

  function logout() {
    setActiveClientId(null)
    clearRole()
    navigate('/', { replace: true })
  }

  const currentPath = location.pathname
  const activeKey = NAV.find(n => currentPath === navPath(n.key))?.key || 'dashboard'

  return (
    <div className={`app-shell${sidebarOpen ? '' : ' app-shell--sidebar-closed'}`}>
      <header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <button className="header__toggle" onClick={() => setSidebarOpen(o => !o)} aria-label="Toggle sidebar">
            {sidebarOpen ? '◀' : '▶'}
          </button>
          <div className="header__logo">
            <span className="header__logo-dot" aria-hidden="true" />
            VoiceIQ
            {activeClient && (
              <span style={{ fontSize: '0.78rem', fontWeight: 400, color: 'var(--c-text-3)', marginLeft: 'var(--space-2)' }}>
                — {activeClient.name}
              </span>
            )}
          </div>
        </div>
        <div className="header__right">
          <span className="header__role-badge header__role-badge--client">
            {activeClient?.name || 'Client'}
          </span>
          <button className="header__role-switch" onClick={logout}>Logout</button>
        </div>
      </header>

      <nav className="sidebar" aria-label="Client navigation">
        <div className="sidebar__section-label">Analytics</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          {NAV.map(({ key, label, icon }) => (
            <button key={key} className={`sidebar__nav-item${activeKey === key ? ' active' : ''}`}
              onClick={() => navigate(navPath(key))}
              aria-current={activeKey === key ? 'page' : undefined}>
              <span className="sidebar__nav-icon" aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </div>

        <div className="sidebar__spacer" />
        <button className="sidebar__nav-item" onClick={logout}
          style={{ fontSize: '0.75rem', justifyContent: 'center', opacity: 0.7, margin: '0 var(--space-2)' }}>
          Logout
        </button>
        <div className="sidebar__brand">VoiceIQ<span style={{ display: 'block', fontSize: '0.65rem', fontWeight: 400, opacity: 0.6, marginTop: 2 }}>Client</span></div>
      </nav>

      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
