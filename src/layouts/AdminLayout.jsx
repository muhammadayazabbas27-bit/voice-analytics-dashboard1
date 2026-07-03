import { useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useRole } from '../context/RoleContext.jsx'
import { useClients } from '../context/ClientsContext.jsx'

const NAV = [
  { key: 'create-client', label: 'Create Client', icon: '+', path: '/admin/create-client' },
  { key: 'manage-clients', label: 'Manage Clients', icon: '☰', path: '/admin/manage-clients' },
]

export default function AdminLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { clearRole } = useRole()
  const { setActiveClientId } = useClients()
  const [sidebarOpen, setSidebarOpen] = useState(true)

  function logout() {
    setActiveClientId(null)
    clearRole()
    navigate('/', { replace: true })
  }

  const currentPath = location.pathname
  const activeKey = NAV.find(n => n.path === currentPath)?.key || 'create-client'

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
          </div>
        </div>
        <div className="header__right">
          <span className="header__role-badge header__role-badge--admin">Admin</span>
          <button className="header__role-switch" onClick={logout}>Logout</button>
        </div>
      </header>

      <nav className="sidebar" aria-label="Admin navigation">
        <div className="sidebar__section-label">Admin Panel</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          {NAV.map(({ key, label, icon, path }) => (
            <button key={key} className={`sidebar__nav-item${activeKey === key ? ' active' : ''}`}
              onClick={() => navigate(path)}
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
        <div className="sidebar__brand">VoiceIQ<span style={{ display: 'block', fontSize: '0.65rem', fontWeight: 400, opacity: 0.6, marginTop: 2 }}>Admin</span></div>
      </nav>

      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
