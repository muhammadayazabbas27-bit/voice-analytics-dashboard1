import { useState, useMemo } from 'react'
import StatusBadge, { ProviderBadge } from './StatusBadge.jsx'
import CallDetailModal from './CallDetailModal.jsx'

const PAGE_SIZE = 25

const COLUMNS = [
  { key: 'startedAt',      label: 'Date / Time' },
  { key: 'provider',       label: 'Provider' },
  { key: 'status',         label: 'Status' },
  { key: 'phoneNumber',    label: 'Phone' },
  { key: 'durationSeconds',label: 'Duration' },
  { key: 'cost',           label: 'Cost' },
  { key: 'endedReason',    label: 'End Reason' },
  { key: 'sentiment',      label: 'Sentiment' },
]

/**
 * CallsTable — paginated, sortable table of NormalizedCall objects.
 *
 * Props:
 *   calls    NormalizedCall[]
 *   loading  boolean
 */
export default function CallsTable({ calls, loading }) {
  const [selectedCall, setSelectedCall] = useState(null)
  const [page, setPage]   = useState(1)
  const [sortKey, setSortKey]   = useState('startedAt')
  const [sortDir, setSortDir]   = useState('desc')

  // ── Sorting ──────────────────────────────────────────────────
  const sorted = useMemo(() => {
    return [...calls].sort((a, b) => {
      let av = a[sortKey], bv = b[sortKey]
      if (av == null) av = ''
      if (bv == null) bv = ''
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av))
    })
  }, [calls, sortKey, sortDir])

  // ── Pagination ───────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const pageSlice  = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function handleSort(key) {
    if (key === sortKey) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('desc') }
    setPage(1)
  }

  // ── Formatters ──────────────────────────────────────────────
  function fmtDate(iso) {
    if (!iso) return '—'
    return new Date(iso).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })
  }

  function fmtDur(s) {
    if (s == null) return '—'
    const m = Math.floor(s / 60), sec = Math.round(s % 60)
    return `${m}:${String(sec).padStart(2, '0')}`
  }

  function fmtCost(c) {
    if (c == null) return '—'
    return `$${Number(c).toFixed(4)}`
  }

  function fmtSentiment(s) {
    if (!s) return '—'
    const map = { Positive: '😊', Neutral: '😐', Negative: '😟' }
    return `${map[s] ?? ''} ${s}`
  }

  function renderCell(call, key) {
    switch (key) {
      case 'startedAt':       return fmtDate(call.startedAt)
      case 'provider':        return <ProviderBadge provider={call.provider} />
      case 'status':          return <StatusBadge status={call.status} />
      case 'phoneNumber':     return call.phoneNumber ?? '—'
      case 'durationSeconds': return fmtDur(call.durationSeconds)
      case 'cost':            return fmtCost(call.cost)
      case 'endedReason':     return call.endedReason ?? '—'
      case 'sentiment':       return fmtSentiment(call.sentiment)
      default:                return '—'
    }
  }

  // ── Skeleton loader ──────────────────────────────────────────
  if (loading && calls.length === 0) {
    return (
      <div className="table-wrap">
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            className="skeleton"
            style={{ height: 40, margin: '4px 16px', borderRadius: 4 }}
          />
        ))}
      </div>
    )
  }

  if (!loading && calls.length === 0) {
    return (
      <div className="table-wrap">
        <div className="empty-state">
          <div className="empty-state__icon">◎</div>
          <div className="empty-state__title">No calls found</div>
          <div className="empty-state__sub">
            Adjust your filters or configure your API credentials in Settings.
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="table-wrap">
        <div className="table-header">
          <span className="table-title">
            Calls ({calls.length.toLocaleString()})
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--c-text-3)' }}>
            Page {page} / {totalPages}
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                {COLUMNS.map(({ key, label }) => (
                  <th
                    key={key}
                    onClick={() => handleSort(key)}
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                    aria-sort={
                      sortKey === key
                        ? sortDir === 'asc' ? 'ascending' : 'descending'
                        : 'none'
                    }
                  >
                    {label}
                    {sortKey === key && (
                      <span style={{ marginLeft: 4, color: 'var(--c-cyan)' }}>
                        {sortDir === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageSlice.map((call) => (
                <tr
                  key={`${call.provider}-${call.id}`}
                  onClick={() => setSelectedCall(call)}
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter') setSelectedCall(call) }}
                  aria-label={`Call ${call.id}`}
                >
                  {COLUMNS.map(({ key }) => (
                    <td key={key}>{renderCell(call, key)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ── Pagination controls ── */}
        {totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--space-2)',
              padding: 'var(--space-4)',
              borderTop: '1px solid var(--c-border)',
            }}
          >
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              ← Prev
            </button>

            {/* Show page numbers with ellipsis */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pg = page <= 3 ? i + 1 : page - 2 + i
              if (pg < 1 || pg > totalPages) return null
              return (
                <button
                  key={pg}
                  className={`btn btn-sm ${pg === page ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setPage(pg)}
                >
                  {pg}
                </button>
              )
            })}

            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* ── Detail Modal ── */}
      {selectedCall && (
        <CallDetailModal
          call={selectedCall}
          onClose={() => setSelectedCall(null)}
        />
      )}
    </>
  )
}
