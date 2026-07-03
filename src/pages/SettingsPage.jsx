import { useState, useEffect, useRef } from 'react'
import { useCredentials } from '../context/CredentialsContext.jsx'
import { testVapiConnection } from '../services/vapiService.js'
import { testRetellConnection } from '../services/retellService.js'
import SettingsLoadingOverlay from '../components/SettingsLoadingOverlay.jsx'

function Toggle({ checked, onChange, id }) {
  return (
    <label className="toggle" htmlFor={id}>
      <input type="checkbox" id={id} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <div className="toggle__track" />
      <div className="toggle__thumb" />
    </label>
  )
}

function ConnectionStatus({ state }) {
  const map = {
    idle:    { cls: 'idle',   label: 'Not tested' },
    ok:      { cls: 'ok',     label: 'Connected' },
    err:     { cls: 'err',    label: 'Failed' },
    testing: { cls: 'idle',   label: 'Testing…' },
  }
  const { cls, label } = map[state] ?? map.idle
  return (
    <div className={`connection-status connection-status--${cls}`}>
      <div className="connection-status__dot" />
      {label}
    </div>
  )
}

function AssistantSummary({ assistants, color }) {
  const valid = assistants.filter((a) => a.id?.trim())
  if (valid.length === 0) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginTop: 'var(--space-1)' }}>
      {valid.map((a) => (
        <div key={a.id} style={{
          display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)',
          padding: '2px 8px', borderRadius: 'var(--radius-sm)',
          background: 'var(--c-surface-2)', fontSize: '0.72rem',
        }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: color, display: 'inline-block' }} />
          <span style={{ fontWeight: 600, color: 'var(--c-text-2)' }}>{a.name || 'Unnamed'}</span>
          <span style={{ color: 'var(--c-text-3)' }}>{a.id}</span>
        </div>
      ))}
    </div>
  )
}

function VapiCard() {
  const { credentials, saveCredentials, clearCredentials } = useCredentials()
  const cred = credentials.vapi

  const [publicKey, setPublicKey] = useState(cred.publicKey)
  const [privateKey, setPrivateKey] = useState(cred.privateKey)
  const [assistants, setAssistants] = useState(
    cred.assistants.length > 0
      ? cred.assistants.map((a) => ({ ...a }))
      : [{ id: '', name: '' }]
  )
  const [connStatus, setConnStatus] = useState(cred.enabled ? 'ok' : 'idle')
  const [errMsg, setErrMsg] = useState('')
  const [dirty, setDirty] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!dirty && cred.enabled) return
    const firstId = assistants[0]?.id?.trim()
    if (!publicKey?.trim() || !privateKey?.trim() || !firstId) {
      if (!saving) { setConnStatus('idle'); setErrMsg('') }
      return
    }
    const timer = setTimeout(async () => {
      setConnStatus('testing')
      const result = await testVapiConnection(privateKey, firstId)
      setConnStatus(result.success ? 'ok' : 'err')
      setErrMsg(result.error ?? '')
    }, 1500)
    return () => clearTimeout(timer)
  }, [publicKey, privateKey, assistants, saving, dirty])

  function markDirty() { setDirty(true); setSaveMsg('') }

  function handlePublicKey(v) { setPublicKey(v); markDirty() }
  function handlePrivateKey(v) { setPrivateKey(v); markDirty() }

  function handleAssistantChange(idx, field, val) {
    setAssistants((prev) => {
      const next = prev.map((a, i) => (i === idx ? { ...a, [field]: val } : a))
      return next
    })
    markDirty()
  }

  function addAssistant() {
    setAssistants((prev) => [...prev, { id: '', name: '' }])
    markDirty()
  }

  function removeAssistant(idx) {
    setAssistants((prev) => prev.filter((_, i) => i !== idx))
    markDirty()
  }

  function handleToggle(enabled) {
    saveCredentials('vapi', { enabled })
  }

  function handleSave() {
    const allFilled = publicKey?.trim() && privateKey?.trim() && assistants.some((a) => a.id?.trim())
    saveCredentials('vapi', {
      publicKey,
      privateKey,
      assistants: assistants.filter((a) => a.id?.trim()),
      ...(allFilled ? { enabled: true } : {}),
    })
    setDirty(false)
    setSaveMsg('Saved')
    setTimeout(() => setSaveMsg(''), 3000)
    if (allFilled) setSaving(true)
  }

  function handleClear() {
    clearCredentials('vapi')
    setPublicKey('')
    setPrivateKey('')
    setAssistants([{ id: '', name: '' }])
    setConnStatus('idle')
    setErrMsg('')
    setDirty(false)
    setSaveMsg('')
    setSaving(false)
  }

  return (
    <div className="settings-card" style={{ position: 'relative' }}>
      {saving && (
        <SettingsLoadingOverlay
          status={connStatus}
          provider="VAPI"
          errorMsg={errMsg}
          onDone={() => setSaving(false)}
        />
      )}
      <div className="settings-card__header">
        <div className="settings-card__title">
          <span style={{ color: 'var(--c-blue)' }}>◉</span>
          VAPI
        </div>
        <div className="toggle-wrap">
          <ConnectionStatus state={connStatus} />
          <span style={{ fontSize: '0.78rem', color: 'var(--c-text-3)' }}>
            {cred.enabled ? 'Enabled' : 'Disabled'}
          </span>
          <Toggle id="vapi-toggle" checked={cred.enabled} onChange={handleToggle} />
        </div>
      </div>

      <div className="settings-card__body">
        <div className="input-group">
          <label htmlFor="vapi-public">Public API Key</label>
          <input id="vapi-public" type="text" className="input" placeholder="vapi_pub_…"
            value={publicKey} onChange={(e) => handlePublicKey(e.target.value)} autoComplete="off" />
        </div>
        <div className="input-group">
          <label htmlFor="vapi-private">Private API Key</label>
          <input id="vapi-private" type="password" className="input" placeholder="vapi_priv_…"
            value={privateKey} onChange={(e) => handlePrivateKey(e.target.value)} autoComplete="off" />
        </div>

        <div className="input-group">
          <label>Assistants</label>
          <AssistantSummary assistants={assistants} color="var(--c-blue)" />
          {assistants.map((asst, idx) => (
            <div key={idx} style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-1)', alignItems: 'center' }}>
              <input type="text" className="input" placeholder="asst_…"
                value={asst.id} onChange={(e) => handleAssistantChange(idx, 'id', e.target.value)}
                style={{ flex: 2 }} autoComplete="off" />
              <input type="text" className="input" placeholder="Label (e.g. Sales)"
                value={asst.name} onChange={(e) => handleAssistantChange(idx, 'name', e.target.value)}
                style={{ flex: 1 }} />
              {assistants.length > 1 && (
                <button className="btn btn-ghost btn-sm" onClick={() => removeAssistant(idx)}
                  style={{ color: 'var(--c-red)', padding: '0 0.4rem', fontSize: '1rem', lineHeight: 1 }}>×</button>
              )}
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={addAssistant}
            style={{ color: 'var(--c-blue)', marginTop: 'var(--space-1)' }}>
            + Add Assistant
          </button>
        </div>

        {errMsg && (
          <div className="error-banner" style={{ fontSize: '0.78rem' }}>{errMsg}</div>
        )}
      </div>

      <div className="settings-card__footer">
        <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', width: '100%', justifyContent: 'flex-end' }}>
          {saveMsg && <span style={{ color: 'var(--c-green)', fontSize: '0.78rem', fontWeight: 600 }}>{saveMsg}</span>}
          <button className="btn btn-ghost btn-sm" onClick={handleClear}>Clear</button>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={!dirty}>Save</button>
        </div>
      </div>
    </div>
  )
}

function RetellCard() {
  const { credentials, saveCredentials, clearCredentials } = useCredentials()
  const cred = credentials.retell

  const [publicKey, setPublicKey] = useState(cred.publicKey)
  const [privateKey, setPrivateKey] = useState(cred.privateKey)
  const [agents, setAgents] = useState(
    cred.agents.length > 0
      ? cred.agents.map((a) => ({ ...a }))
      : [{ id: '', name: '' }]
  )
  const [connStatus, setConnStatus] = useState(cred.enabled ? 'ok' : 'idle')
  const [errMsg, setErrMsg] = useState('')
  const [dirty, setDirty] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!dirty && cred.enabled) return
    const firstId = agents[0]?.id?.trim()
    if (!privateKey?.trim() || !firstId) {
      if (!saving) { setConnStatus('idle'); setErrMsg('') }
      return
    }
    const timer = setTimeout(async () => {
      setConnStatus('testing')
      const result = await testRetellConnection(privateKey, firstId)
      setConnStatus(result.success ? 'ok' : 'err')
      setErrMsg(result.error ?? '')
    }, 1500)
    return () => clearTimeout(timer)
  }, [privateKey, agents, saving, dirty])

  function markDirty() { setDirty(true); setSaveMsg('') }

  function handlePublicKey(v) { setPublicKey(v); markDirty() }
  function handlePrivateKey(v) { setPrivateKey(v); markDirty() }

  function handleAgentChange(idx, field, val) {
    setAgents((prev) => {
      const next = prev.map((a, i) => (i === idx ? { ...a, [field]: val } : a))
      return next
    })
    markDirty()
  }

  function addAgent() {
    setAgents((prev) => [...prev, { id: '', name: '' }])
    markDirty()
  }

  function removeAgent(idx) {
    setAgents((prev) => prev.filter((_, i) => i !== idx))
    markDirty()
  }

  function handleToggle(enabled) {
    saveCredentials('retell', { enabled })
  }

  function handleSave() {
    const allFilled = privateKey?.trim() && agents.some((a) => a.id?.trim())
    const seen = new Set()
    const deduped = agents.filter((a) => {
      const id = a.id?.trim()
      if (!id || seen.has(id)) return false
      seen.add(id)
      return true
    })
    saveCredentials('retell', {
      publicKey,
      privateKey,
      agents: deduped,
      ...(allFilled ? { enabled: true } : {}),
    })
    setDirty(false)
    setSaveMsg('Saved')
    setTimeout(() => setSaveMsg(''), 3000)
    if (allFilled) setSaving(true)
  }

  function handleClear() {
    clearCredentials('retell')
    setPublicKey('')
    setPrivateKey('')
    setAgents([{ id: '', name: '' }])
    setConnStatus('idle')
    setErrMsg('')
    setDirty(false)
    setSaveMsg('')
    setSaving(false)
  }

  return (
    <div className="settings-card" style={{ position: 'relative' }}>
      {saving && (
        <SettingsLoadingOverlay
          status={connStatus}
          provider="Retell AI"
          errorMsg={errMsg}
          onDone={() => setSaving(false)}
        />
      )}
      <div className="settings-card__header">
        <div className="settings-card__title">
          <span style={{ color: 'var(--c-purple)' }}>◉</span>
          Retell AI
        </div>
        <div className="toggle-wrap">
          <ConnectionStatus state={connStatus} />
          <span style={{ fontSize: '0.78rem', color: 'var(--c-text-3)' }}>
            {cred.enabled ? 'Enabled' : 'Disabled'}
          </span>
          <Toggle id="retell-toggle" checked={cred.enabled} onChange={handleToggle} />
        </div>
      </div>

      <div className="settings-card__body">
        <div className="input-group">
          <label htmlFor="retell-public">Public API Key</label>
          <input id="retell-public" type="text" className="input" placeholder="retell_pub_…"
            value={publicKey} onChange={(e) => handlePublicKey(e.target.value)} autoComplete="off" />
        </div>
        <div className="input-group">
          <label htmlFor="retell-private">Private API Key</label>
          <input id="retell-private" type="password" className="input" placeholder="retell_priv_…"
            value={privateKey} onChange={(e) => handlePrivateKey(e.target.value)} autoComplete="off" />
        </div>

        <div className="input-group">
          <label>Agents</label>
          <AssistantSummary assistants={agents} color="var(--c-purple)" />
          {agents.map((ag, idx) => (
            <div key={idx} style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-1)', alignItems: 'center' }}>
              <input type="text" className="input" placeholder="agent_…"
                value={ag.id} onChange={(e) => handleAgentChange(idx, 'id', e.target.value)}
                style={{ flex: 2 }} autoComplete="off" />
              <input type="text" className="input" placeholder="Label (e.g. Support)"
                value={ag.name} onChange={(e) => handleAgentChange(idx, 'name', e.target.value)}
                style={{ flex: 1 }} />
              {agents.length > 1 && (
                <button className="btn btn-ghost btn-sm" onClick={() => removeAgent(idx)}
                  style={{ color: 'var(--c-red)', padding: '0 0.4rem', fontSize: '1rem', lineHeight: 1 }}>×</button>
              )}
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" onClick={addAgent}
            style={{ color: 'var(--c-purple)', marginTop: 'var(--space-1)' }}>
            + Add Agent
          </button>
        </div>

        {errMsg && (
          <div className="error-banner" style={{ fontSize: '0.78rem' }}>{errMsg}</div>
        )}
      </div>

      <div className="settings-card__footer">
        <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', width: '100%', justifyContent: 'flex-end' }}>
          {saveMsg && <span style={{ color: 'var(--c-green)', fontSize: '0.78rem', fontWeight: 600 }}>{saveMsg}</span>}
          <button className="btn btn-ghost btn-sm" onClick={handleClear}>Clear</button>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={!dirty}>Save</button>
        </div>
      </div>
    </div>
  )
}

export default function SettingsPage() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Settings</h1>
          <p className="page-header__subtitle">
            Manage API credentials — stored locally in your browser
          </p>
        </div>
      </div>

      <div className="error-banner" style={{ background: 'var(--c-amber-dim)', borderColor: 'var(--c-amber)', color: 'var(--c-amber)' }}>
        ⚠ Credentials are stored in localStorage. Do not use this on shared computers.
      </div>

      <div className="settings-grid">
        <VapiCard />
        <RetellCard />
      </div>
    </>
  )
}
