import { useMemo } from 'react'
import { useDashboardData } from '../hooks/useDashboardData.js'
import { useFilters } from '../hooks/useFilters.js'
import { exportToCSV, exportToJSON } from '../utils/exportUtils.js'
import FilterBar from '../components/FilterBar.jsx'
import CallsTable from '../components/CallsTable.jsx'

export default function CallsPage() {
  const {
    filters, setDateRange, setProvider, setStatus,
    setSearch, resetFilters, applyPreset, applyFiltersToCallList,
  } = useFilters()

  const { allCalls, loading, errors } = useDashboardData(filters)

  const visibleCalls = useMemo(
    () => applyFiltersToCallList(allCalls),
    [allCalls, applyFiltersToCallList]
  )

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">All Calls</h1>
          <p className="page-header__subtitle">
            {visibleCalls.length.toLocaleString()} calls matched
          </p>
        </div>
        <div className="page-header__actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => exportToCSV(visibleCalls)}
            disabled={visibleCalls.length === 0}
          >
            ↓ Export CSV
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => exportToJSON(visibleCalls)}
            disabled={visibleCalls.length === 0}
          >
            ↓ Export JSON
          </button>
        </div>
      </div>

      {errors.vapi && (
        <div className="error-banner">⚠ VAPI: {errors.vapi}</div>
      )}
      {errors.retell && (
        <div className="error-banner">⚠ Retell: {errors.retell}</div>
      )}

      <FilterBar
        filters={filters}
        setDateRange={setDateRange}
        setProvider={setProvider}
        setStatus={setStatus}
        setSearch={setSearch}
        resetFilters={resetFilters}
        applyPreset={applyPreset}
        showSearch={true}
      />

      <CallsTable calls={visibleCalls} loading={loading} />
    </>
  )
}
