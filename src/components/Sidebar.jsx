import { useRole } from '../context/RoleContext.jsx'
import { useClients } from '../context/ClientsContext.jsx'

const ALL_TOP = [
  { key: 'dashboard',  label: 'Analytics',   icon: '▦' },
  { key: 'calls',      label: 'Call History', icon: '◎' },
  { key: 'vapiLogs',   label: 'VAPI Logs',   icon: '▶' },
  { key: 'retellLogs', label: 'Retell Logs', icon: '▣' },
]

const ALL_BOTTOM = [
  { key: 'calendar', label: 'Calendar', icon: '⊟' },
  { key: 'crm',      label: 'CRM',      icon: '⊞' },
  { key: 'settings', label: 'Settings', icon: '⊕' },
]

const ADMIN_CLIENT = [
  { key: 'createClient',  label: 'Create Client',  icon: '+' },
  { key: 'manageClients', label: 'Manage Clients', icon: '☰' },
]

const CLIENT_TOP = [
  { key: 'dashboard',  label: 'Analytics',   icon: '▦' },
  { key: 'calls',      label: 'Call History', icon: '◎' },
  { key: 'vapiLogs',   label: 'VAPI Logs',   icon: '▶' },
  { key: 'retellLogs', label: 'Retell Logs', icon: '▣' },
]

const CLIENT_BOTTOM = [
  { key: 'calendar', label: 'Calendar', icon: '⊟' },
  { key: 'crm',      label: 'CRM',      icon: '⊞' },
]

export default function Sidebar({ activePage, onNavigate, sidebarOpen, onToggleSidebar }) {
  const { isAdmin, setRole } = useRole()
  const { setActiveClientId } = useClients()

  function switchRole() {
    setActiveClientId(null)
    setRole(isAdmin ? 'client' : 'admin')
  }

  if (isAdmin) {
    return (
      <nav className="sidebar" aria-label="Primary navigation">
        <div className="sidebar__section-label">Analytics</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          {ALL_TOP.map(({ key, label, icon }) => (
            <button key={key} className={`sidebar__nav-item${activePage === key ? ' active' : ''}`}
              onClick={() => onNavigate(key)} aria-current={activePage === key ? 'page' : undefined}>
              <span className="sidebar__nav-icon" aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </div>

        <div style={{ flex: '0 0 var(--space-2)' }} />
        <div className="sidebar__section-label">Client Management</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          {ADMIN_CLIENT.map(({ key, label, icon }) => (
            <button key={key} className={`sidebar__nav-item${activePage === key ? ' active' : ''}`}
              onClick={() => onNavigate(key)} aria-current={activePage === key ? 'page' : undefined}>
              <span className="sidebar__nav-icon" aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </div>

        <div style={{ flex: '0 0 var(--space-2)' }} />
        <div className="sidebar__section-label">Tools</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          {ALL_BOTTOM.map(({ key, label, icon }) => (
            <button key={key} className={`sidebar__nav-item${activePage === key ? ' active' : ''}`}
              onClick={() => onNavigate(key)} aria-current={activePage === key ? 'page' : undefined}>
              <span className="sidebar__nav-icon" aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </div>

        <div className="sidebar__spacer" />
        <div style={{ padding: 'var(--space-2)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <button className="sidebar__nav-item" onClick={switchRole}
            style={{ fontSize: '0.75rem', justifyContent: 'center', opacity: 0.7 }}>
            Switch to Client View
          </button>
        </div>
        <div className="sidebar__brand">VoiceIQ<span style={{ display: 'block', fontSize: '0.65rem', fontWeight: 400, opacity: 0.6, marginTop: 2 }}>Admin</span></div>
      </nav>
    )
  }

  return (
    <nav className="sidebar" aria-label="Primary navigation">
      <div className="sidebar__section-label">Analytics</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
        {CLIENT_TOP.map(({ key, label, icon }) => (
          <button key={key} className={`sidebar__nav-item${activePage === key ? ' active' : ''}`}
            onClick={() => onNavigate(key)} aria-current={activePage === key ? 'page' : undefined}>
            <span className="sidebar__nav-icon" aria-hidden="true">{icon}</span>{label}
          </button>
        ))}
      </div>

      <div style={{ flex: '0 0 var(--space-2)' }} />
      <div className="sidebar__section-label">Tools</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
        {CLIENT_BOTTOM.map(({ key, label, icon }) => (
          <button key={key} className={`sidebar__nav-item${activePage === key ? ' active' : ''}`}
            onClick={() => onNavigate(key)} aria-current={activePage === key ? 'page' : undefined}>
            <span className="sidebar__nav-icon" aria-hidden="true">{icon}</span>{label}
          </button>
        ))}
      </div>

      <div className="sidebar__spacer" />
      <div style={{ padding: 'var(--space-2)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <button className="sidebar__nav-item" onClick={switchRole}
          style={{ fontSize: '0.75rem', justifyContent: 'center', opacity: 0.7 }}>
          Switch to Admin View
        </button>
      </div>
      <div className="sidebar__brand">VoiceIQ<span style={{ display: 'block', fontSize: '0.65rem', fontWeight: 400, opacity: 0.6, marginTop: 2 }}>Client</span></div>
    </nav>
  )
}
