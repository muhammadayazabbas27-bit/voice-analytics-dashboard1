import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useClients } from '../context/ClientsContext.jsx'
import { useRole } from '../context/RoleContext.jsx'
import { slugify } from '../utils/slugify.js'

const ALL_PAGES = [
  { key: 'dashboard',  label: 'Analytics' },
  { key: 'calls',      label: 'Call History' },
  { key: 'vapiLogs',   label: 'VAPI Logs' },
  { key: 'retellLogs', label: 'Retell Logs' },
  { key: 'calendar',   label: 'Calendar' },
  { key: 'crm',        label: 'CRM' },
]

export default function ManageClientsPage() {
  const { clients, updateClient, deleteClient, setActiveClientId } = useClients()
  const { setRole } = useRole()
  const [selected, setSelected] = useState(null)

  const navigate = useNavigate()

  function handleAccess(c) {
    setActiveClientId(c.id)
    setRole('client')
    navigate(`/dashboard/${slugify(c.name)}`, { replace: true })
  }

  function togglePage(pageKey) {
    if (!selected) return
    const current = selected.enabledPages || ['dashboard', 'calls']
    const next = current.includes(pageKey)
      ? current.filter(k => k !== pageKey)
      : [...current, pageKey]
    updateClient(selected.id, { enabledPages: next })
    setSelected({ ...selected, enabledPages: next })
  }

  function handleDelete(id) {
    if (window.confirm('Delete this client permanently?')) {
      deleteClient(id)
      if (selected?.id === id) setSelected(null)
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Manage Clients</h1>
          <p className="page-header__subtitle">View, edit, or access client dashboards</p>
        </div>
      </div>

      {clients.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon">⊕</div>
          <div className="empty-state__title">No clients yet</div>
          <div className="empty-state__sub">Create a client first to manage them here.</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Pin</th><th>Status</th><th>Vapi</th><th>Retell</th><th>Action</th></tr>
            </thead>
            <tbody>
              {clients.map(c => (
                <tr key={c.id} onClick={() => setSelected(c)} style={{ cursor: 'pointer' }}>
                  <td>{c.name}</td>
                  <td>{c.pin}</td>
                  <td><span className={`badge ${c.active ? 'badge-success' : 'badge-error'}`}>{c.active ? 'Active' : 'Inactive'}</span></td>
                  <td>{c.vapi?.assistants?.length || c.vapi?.assistantId ? `✓ (${c.vapi?.assistants?.length || 1})` : '—'}</td>
                  <td>{c.retell?.assistants?.length || c.retell?.assistantId ? `✓ (${c.retell?.assistants?.length || 1})` : '—'}</td>
                  <td>
                    <button className="btn btn-primary btn-sm" onClick={e => { e.stopPropagation(); handleAccess(c) }}>
                      Access Dashboard
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-panel" onClick={e => e.stopPropagation()} style={{ width: 'min(540px, 100%)' }}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{selected.name}</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="modal-section">
                <div className="modal-section-title">Client Info</div>
                <div className="meta-grid">
                  <div className="meta-item"><span className="meta-item__key">Pin</span><span className="meta-item__val">{selected.pin}</span></div>
                  <div className="meta-item"><span className="meta-item__key">Status</span><span className="meta-item__val">{selected.active ? 'Active' : 'Inactive'}</span></div>
                  <div className="meta-item"><span className="meta-item__key">Created</span><span className="meta-item__val">{new Date(selected.createdAt).toLocaleDateString()}</span></div>
                </div>
              </div>

              <div className="modal-section">
                <div className="modal-section-title">Vapi</div>
                <div className="meta-grid">
                  <div className="meta-item"><span className="meta-item__key">Public Key</span><span className="meta-item__val" style={{ fontSize: '0.75rem' }}>{selected.vapi?.publicKey || '—'}</span></div>
                  {selected.vapi?.assistants?.length > 0 ? (
                    <div className="meta-item" style={{ gridColumn: '1/-1' }}>
                      <span className="meta-item__key">Assistants ({selected.vapi.assistants.length})</span>
                      <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {selected.vapi.assistants.map((a, i) => (
                          <span key={i} style={{ fontSize: '0.75rem', color: 'var(--c-text-2)' }}>• {a.name || a.id}</span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="meta-item"><span className="meta-item__key">Assistant ID</span><span className="meta-item__val" style={{ fontSize: '0.75rem' }}>{selected.vapi?.assistantId || '—'}</span></div>
                  )}
                </div>
              </div>

              <div className="modal-section">
                <div className="modal-section-title">Retell</div>
                <div className="meta-grid">
                  <div className="meta-item"><span className="meta-item__key">API Key</span><span className="meta-item__val" style={{ fontSize: '0.75rem' }}>{selected.retell?.apiKey ? '••••••' + selected.retell.apiKey.slice(-4) : '—'}</span></div>
                  {selected.retell?.assistants?.length > 0 ? (
                    <div className="meta-item" style={{ gridColumn: '1/-1' }}>
                      <span className="meta-item__key">Assistants ({selected.retell.assistants.length})</span>
                      <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {selected.retell.assistants.map((a, i) => (
                          <span key={i} style={{ fontSize: '0.75rem', color: 'var(--c-text-2)' }}>• {a.name || a.id}</span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="meta-item"><span className="meta-item__key">Assistant ID</span><span className="meta-item__val" style={{ fontSize: '0.75rem' }}>{selected.retell?.assistantId || '—'}</span></div>
                  )}
                </div>
              </div>

              <div className="modal-section">
                <div className="modal-section-title">Dashboard Pages</div>
                <p style={{ fontSize: '0.78rem', color: 'var(--c-text-3)', marginBottom: 'var(--space-3)' }}>
                  Toggle which pages this client can see:
                </p>
                <div className="chips-grid">
                  {ALL_PAGES.map(p => {
                    const on = (selected.enabledPages || ['dashboard', 'calls']).includes(p.key)
                    return (
                      <button key={p.key}
                        className={`chip ${on ? 'active' : ''}`}
                        onClick={() => togglePage(p.key)}
                        style={on ? {} : { opacity: 0.6 }}>
                        {p.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
                <button className="btn btn-primary" onClick={() => handleAccess(selected)}>
                  Access Dashboard
                </button>
                <button className="btn btn-danger" onClick={() => handleDelete(selected.id)}>
                  Delete Client
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
