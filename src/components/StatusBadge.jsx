/**
 * StatusBadge — renders a colored pill for call status.
 */
export default function StatusBadge({ status }) {
  if (!status) return <span className="text-muted">—</span>

  const s = String(status).toLowerCase()

  let cls = 'badge'
  if (s === 'ended') cls += ' badge-ended'
  else if (s === 'failed' || s === 'error') cls += ' badge-failed'
  else cls += ' badge-pending'

  return <span className={cls}>{status}</span>
}

/**
 * ProviderBadge — renders a pill for vapi or retell.
 */
export function ProviderBadge({ provider }) {
  const cls = provider === 'vapi' ? 'badge-vapi' : 'badge-retell'
  return <span className={cls}>{provider}</span>
}
