import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useClients } from '../context/ClientsContext.jsx'
import { useRole } from '../context/RoleContext.jsx'
import { slugify } from '../utils/slugify.js'

export default function CreateClientPage() {
  const { clients, addClient, setActiveClientId } = useClients()
  const { setRole } = useRole()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [vapiPub, setVapiPub] = useState('')
  const [vapiPriv, setVapiPriv] = useState('')
  const [vapiAsst, setVapiAsst] = useState('')
  const [vapiExtraAssts, setVapiExtraAssts] = useState([])
  const [retellKey, setRetellKey] = useState('')
  const [retellAsst, setRetellAsst] = useState('')
  const [retellExtraAssts, setRetellExtraAssts] = useState([])
  const [pin, setPin] = useState('')
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState(null)

  function buildVapiAssts() {
    const list = []
    if (vapiAsst.trim()) list.push({ id: vapiAsst.trim(), name: name.trim() || 'Assistant' })
    for (const a of vapiExtraAssts) {
      if (a.id.trim()) list.push({ id: a.id.trim(), name: a.name.trim() || a.id.trim() })
    }
    return list
  }

  function buildRetellAssts() {
    const list = []
    if (retellAsst.trim()) list.push({ id: retellAsst.trim(), name: name.trim() || 'Agent' })
    for (const a of retellExtraAssts) {
      if (a.id.trim()) list.push({ id: a.id.trim(), name: a.name.trim() || a.id.trim() })
    }
    return list
  }

  function handleCreate() {
    if (!name.trim() || !pin.trim()) return
    const vapiAssts = buildVapiAssts()
    const retellAssts = buildRetellAssts()
    const client = addClient({
      name: name.trim(),
      pin: pin.trim(),
      vapi: {
        publicKey: vapiPub.trim(),
        privateKey: vapiPriv.trim(),
        assistantId: vapiAssts[0]?.id || '',
        assistants: vapiAssts,
      },
      retell: {
        apiKey: retellKey.trim(),
        assistantId: retellAssts[0]?.id || '',
        assistants: retellAssts,
      },
      enabledPages: ['dashboard', 'calls'],
    })
    setCreating(true)
    setTimeout(() => {
      setCreating(false)
      setCreated(client)
      setName(''); setVapiPub(''); setVapiPriv(''); setVapiAsst(''); setVapiExtraAssts([])
      setRetellKey(''); setRetellAsst(''); setRetellExtraAssts([]); setPin('')
    }, 3000)
  }

  if (creating) {
    return (
      <div className="page-center">
        <div className="creating-card">
          <div className="spinner-ring" style={{ width: 56, height: 56, borderWidth: 4 }} />
          <div className="creating-card__text">Creating a client dashboard...</div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Create Client</h1>
          <p className="page-header__subtitle">Add a new client with API credentials</p>
        </div>
      </div>

      <div className="settings-card">
        <div className="settings-card__body">
          <div className="input-group">
            <label>Client Name</label>
            <input className="input" placeholder="e.g. ABC Corp" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="input-group">
            <label style={{ color: 'var(--c-blue)' }}>Vapi Public API Key</label>
            <input className="input" placeholder="vapi_pub_…" value={vapiPub} onChange={e => setVapiPub(e.target.value)} />
          </div>
          <div className="input-group">
            <label style={{ color: 'var(--c-blue)' }}>Vapi Private API Key</label>
            <input className="input" type="password" placeholder="vapi_priv_…" value={vapiPriv} onChange={e => setVapiPriv(e.target.value)} />
          </div>
          <div className="input-group">
            <label style={{ color: 'var(--c-blue)' }}>Vapi Assistant ID</label>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <input className="input" placeholder="asst_…" value={vapiAsst} onChange={e => setVapiAsst(e.target.value)} style={{ flex: 1 }} />
              <button className="btn btn-secondary btn-sm" onClick={() => setVapiExtraAssts(prev => [...prev, { name: '', id: '' }])} style={{ whiteSpace: 'nowrap' }}>+ Add Assistant</button>
            </div>
            {vapiExtraAssts.map((a, i) => (
              <div key={i} style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)', alignItems: 'center' }}>
                <input className="input" placeholder="Name" value={a.name} onChange={e => { const n = [...vapiExtraAssts]; n[i] = { ...n[i], name: e.target.value }; setVapiExtraAssts(n) }} style={{ flex: 1 }} />
                <input className="input" placeholder="asst_…" value={a.id} onChange={e => { const n = [...vapiExtraAssts]; n[i] = { ...n[i], id: e.target.value }; setVapiExtraAssts(n) }} style={{ flex: 1 }} />
                <button className="btn btn-ghost btn-sm" onClick={() => setVapiExtraAssts(prev => prev.filter((_, idx) => idx !== i))}>×</button>
              </div>
            ))}
          </div>
          <div className="input-group">
            <label style={{ color: 'var(--c-purple)' }}>Retell API Key</label>
            <input className="input" type="password" placeholder="retell_…" value={retellKey} onChange={e => setRetellKey(e.target.value)} />
          </div>
          <div className="input-group">
            <label style={{ color: 'var(--c-purple)' }}>Retell Assistant ID</label>
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <input className="input" placeholder="agent_…" value={retellAsst} onChange={e => setRetellAsst(e.target.value)} style={{ flex: 1 }} />
              <button className="btn btn-secondary btn-sm" onClick={() => setRetellExtraAssts(prev => [...prev, { name: '', id: '' }])} style={{ whiteSpace: 'nowrap' }}>+ Add Assistant</button>
            </div>
            {retellExtraAssts.map((a, i) => (
              <div key={i} style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)', alignItems: 'center' }}>
                <input className="input" placeholder="Name" value={a.name} onChange={e => { const n = [...retellExtraAssts]; n[i] = { ...n[i], name: e.target.value }; setRetellExtraAssts(n) }} style={{ flex: 1 }} />
                <input className="input" placeholder="agent_…" value={a.id} onChange={e => { const n = [...retellExtraAssts]; n[i] = { ...n[i], id: e.target.value }; setRetellExtraAssts(n) }} style={{ flex: 1 }} />
                <button className="btn btn-ghost btn-sm" onClick={() => setRetellExtraAssts(prev => prev.filter((_, idx) => idx !== i))}>×</button>
              </div>
            ))}
          </div>
          <div className="input-group">
            <label>Client Unique Pin Code</label>
            <input className="input" type="password" placeholder="e.g. 1234" value={pin} onChange={e => setPin(e.target.value)} />
          </div>
          <button className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: 'var(--space-2)' }}
            onClick={handleCreate} disabled={!name.trim() || !pin.trim() || creating}>
            Create
          </button>
        </div>
      </div>

      {created && (
        <div style={{ marginTop: 'var(--space-4)' }}>
          <div className="settings-card">
            <div className="settings-card__header">
              <div className="settings-card__title">{created.name}</div>
              <span className={`badge ${created.active ? 'badge-success' : 'badge-error'}`}>
                {created.active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="settings-card__body">
              <div className="meta-grid">
                <div className="meta-item"><span className="meta-item__key">Pin</span><span className="meta-item__val">{created.pin}</span></div>
                <div className="meta-item"><span className="meta-item__key">Vapi Assistants</span><span className="meta-item__val">{created.vapi?.assistants?.length || (created.vapi?.assistantId ? 1 : 0)}</span></div>
                <div className="meta-item"><span className="meta-item__key">Retell Assistants</span><span className="meta-item__val">{created.retell?.assistants?.length || (created.retell?.assistantId ? 1 : 0)}</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {clients.length > 0 && (
        <div style={{ marginTop: 'var(--space-4)' }}>
          <div className="table-wrap">
            <div className="table-header">
              <div className="table-title">All Clients</div>
            </div>
            <table>
              <thead>
                <tr><th>Name</th><th>Pin</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {clients.map(c => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.pin}</td>
                    <td><span className={`badge ${c.active ? 'badge-success' : 'badge-error'}`}>{c.active ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); setActiveClientId(c.id); setRole('client'); navigate(`/dashboard/${slugify(c.name)}`, { replace: true }) }}>Access Client Dashboard</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
