import { useFilters, DATE_PRESETS } from '../hooks/useFilters.js'

const PRESET_LABELS = [
  { key: 'today',      label: 'Today' },
  { key: 'last7days',  label: '7D' },
  { key: 'last30days', label: '30D' },
  { key: 'thisMonth',  label: 'Month' },
]

export default function FilterBar({
  filters,
  setDateRange,
  setProvider,
  setStatus,
  setSearch,
  resetFilters,
  applyPreset,
  showSearch = true,
}) {
  const fromVal = filters.dateRange.from
    ? filters.dateRange.from.toISOString().slice(0, 10)
    : ''
  const toVal = filters.dateRange.to
    ? filters.dateRange.to.toISOString().slice(0, 10)
    : ''

  return (
    <div className="filter-bar">
      <div className="filter-bar__group">
        <span className="filter-bar__label">Period</span>
        <div className="chip-group">
          {PRESET_LABELS.map(({ key, label }) => (
            <button
              key={key}
              className="chip"
              onClick={() => applyPreset(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-bar__divider" />

      <div className="filter-bar__group">
        <span style={{ fontSize: '0.85rem', color: 'var(--c-text-3)' }}>📅</span>
        <input
          type="date"
          className="input"
          value={fromVal}
          onChange={(e) =>
            setDateRange(
              e.target.value ? new Date(e.target.value) : null,
              filters.dateRange.to
            )
          }
          aria-label="From date"
        />
        <span className="text-muted" style={{ fontSize: '0.75rem' }}>→</span>
        <input
          type="date"
          className="input"
          value={toVal}
          onChange={(e) =>
            setDateRange(
              filters.dateRange.from,
              e.target.value ? new Date(e.target.value) : null
            )
          }
          aria-label="To date"
        />
      </div>

      <div className="filter-bar__divider" />

      <div className="filter-bar__group">
        <span className="filter-bar__label">Provider</span>
        <div className="chip-group">
          {['all', 'vapi', 'retell'].map((p) => (
            <button
              key={p}
              className={`chip${filters.provider === p ? ' active' : ''}`}
              onClick={() => setProvider(p)}
            >
              {p === 'all' ? 'All' : p.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-bar__divider" />

      <div className="filter-bar__group">
        <span className="filter-bar__label">Status</span>
        <div className="chip-group">
          {['all', 'ended', 'failed'].map((s) => (
            <button
              key={s}
              className={`chip${filters.status === s ? ' active' : ''}`}
              onClick={() => setStatus(s)}
            >
              {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {showSearch && (
        <>
          <div className="filter-bar__divider" />
          <div className="search-input-wrap">
            <span className="search-icon">⊘</span>
            <input
              type="text"
              className="input"
              placeholder="Search transcript, phone…"
              value={filters.searchQuery}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search calls"
            />
          </div>
        </>
      )}

      <button className="btn btn-ghost btn-sm" onClick={resetFilters}>
        Reset
      </button>
    </div>
  )
}
