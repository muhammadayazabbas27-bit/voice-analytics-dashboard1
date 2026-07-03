import { useRole } from '../context/RoleContext.jsx'
import { useClients } from '../context/ClientsContext.jsx'

export default function Header({ lastRefreshed, sidebarOpen, onToggleSidebar }) {
  const { isAdmin, role, setRole } = useRole()
  const { activeClient, setActiveClientId } = useClients()

  const formatted = lastRefreshed
    ? lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '—'

  function handleSwitch() {
    setActiveClientId(null)
    setRole(isAdmin ? 'client' : 'admin')
  }

  return (
    <header className="header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
        <button className="header__toggle" onClick={onToggleSidebar} aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}>
          {sidebarOpen ? '◀' : '▶'}
        </button>
        <div className="header__logo">
          <span className="header__logo-dot" aria-hidden="true" />
          VoiceIQ
          {!isAdmin && activeClient && (
            <span style={{ fontSize: '0.78rem', fontWeight: 400, color: 'var(--c-text-3)', marginLeft: 'var(--space-2)' }}>
              — {activeClient.name}
            </span>
          )}
        </div>
      </div>
      <div className="header__right">
        <span className={`header__role-badge header__role-badge--${role}`}>
          {isAdmin ? 'Admin' : activeClient?.name || 'Client'}
        </span>
        <button className="header__role-switch" onClick={handleSwitch}>
          Switch to {isAdmin ? 'Client' : 'Admin'}
        </button>
        <span className="header__refresh-info">
          Last synced: <span>{formatted}</span>
        </span>
      </div>
    </header>
  )
}
