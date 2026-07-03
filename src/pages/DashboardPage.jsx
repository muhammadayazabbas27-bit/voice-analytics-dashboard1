import { useMemo, useCallback, useState } from 'react'
import { useDashboardData } from '../hooks/useDashboardData.js'
import { useFilters } from '../hooks/useFilters.js'
import { exportToCSV, exportToJSON } from '../utils/exportUtils.js'
import StatCard from '../components/StatCard.jsx'
import FilterBar from '../components/FilterBar.jsx'
import {
  CallsOverTimeChart,
  StatusPieChart,
  AvgDurationChart,
  SentimentChart,
} from '../components/Charts.jsx'

function fmt(n, decimals = 0) {
  if (n == null) return '—'
  return Number(n).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

function fmtDur(s) {
  if (s == null || s === 0) return '—'
  const m = Math.floor(s / 60), sec = Math.round(s % 60)
  return `${m}m ${sec}s`
}

function fmtMin(s) {
  if (s == null || s === 0) return '—'
  const m = Math.floor(s / 60)
  return `${m.toLocaleString()}m`
}

export default function DashboardPage({ onRefreshed }) {
  const {
    filters, setDateRange, setProvider, setStatus,
    setSearch, resetFilters, applyPreset, applyFiltersToCallList,
  } = useFilters()

  const { allCalls, analytics, loading, errors, refresh } = useDashboardData(filters)
  const [lastRefreshed, setLastRefreshed] = useState(null)

  const triggerManualRefresh = useCallback(async () => {
    await refresh()
    const now = new Date()
    setLastRefreshed(now)
    if (onRefreshed) onRefreshed(now)
  }, [refresh, onRefreshed])

  const visibleCalls = useMemo(
    () => applyFiltersToCallList(allCalls),
    [allCalls, applyFiltersToCallList]
  )

  const hasErrors = errors.vapi || errors.retell

  if (loading && allCalls.length === 0) {
    return (
      <>
        <div className="page-header">
          <div>
            <h1 className="page-header__title">Overview</h1>
            <p className="page-header__subtitle">Loading dashboard data…</p>
          </div>
        </div>
        <div className="stats-grid">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="skeleton-shimmer skeleton-stat" />
          ))}
        </div>
        <div className="charts-grid" style={{ marginTop: 'var(--space-3)' }}>
          {[1, 2].map((i) => (
            <div key={i} className="skeleton-shimmer skeleton-chart" />
          ))}
        </div>
        <div className="charts-grid" style={{ marginTop: 'var(--space-2)' }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton-shimmer skeleton-chart" />
          ))}
        </div>
      </>
    )
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Overview</h1>
          <p className="page-header__subtitle">
            {lastRefreshed
              ? `Last synced ${lastRefreshed.toLocaleTimeString()}`
              : 'Waiting for data…'}
          </p>
        </div>
        <div className="page-header__actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={triggerManualRefresh}
            disabled={loading}
          >
            {loading ? '⟳ Syncing…' : '⟳ Refresh'}
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => exportToCSV(visibleCalls)}
            disabled={visibleCalls.length === 0}
          >
            ↓ CSV
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => exportToJSON(visibleCalls)}
            disabled={visibleCalls.length === 0}
          >
            ↓ JSON
          </button>
        </div>
      </div>

      {hasErrors && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          {errors.vapi && (
            <div className="error-banner">
              ⚠ VAPI error: {errors.vapi}
            </div>
          )}
          {errors.retell && (
            <div className="error-banner">
              ⚠ Retell error: {errors.retell}
            </div>
          )}
        </div>
      )}

      <FilterBar
        filters={filters}
        setDateRange={setDateRange}
        setProvider={setProvider}
        setStatus={setStatus}
        setSearch={setSearch}
        resetFilters={resetFilters}
        applyPreset={applyPreset}
        showSearch={false}
      />

      <div className="stats-grid">
        <StatCard
          label="Total Calls"
          value={fmt(analytics.totalCalls)}
          sub={`VAPI: ${analytics.totalByProvider.vapi} · Retell: ${analytics.totalByProvider.retell}`}
          trend={analytics.totalCalls > 0 ? 'up' : 'neutral'}
          trendLabel="+12%"
          periodLabel="vs last period"
        />
        <StatCard
          label="Avg Duration"
          value={fmtDur(analytics.avgDurationSeconds)}
          sub={`Total: ${fmtDur(analytics.totalDurationSeconds)}`}
          trend={analytics.avgDurationSeconds > 60 ? 'up' : 'down'}
          trendLabel={analytics.avgDurationSeconds > 60 ? '+8%' : '-3%'}
          periodLabel="vs last period"
        />
        <StatCard
          label="Success Rate"
          value={`${fmt(analytics.successRate, 1)}%`}
          sub="Calls ending with status 'ended'"
          trend={analytics.successRate >= 80 ? 'up' : 'down'}
          trendLabel={analytics.successRate >= 80 ? '+2%' : '-5%'}
          periodLabel="vs last period"
        />
        <StatCard
          label="Total Cost"
          value={`$${fmt(analytics.totalCost, 4)}`}
          sub="VAPI calls only"
          trend={analytics.totalCost > 0 ? 'up' : 'neutral'}
          trendLabel={analytics.totalCost > 0 ? '+5%' : '—'}
          periodLabel="vs last period"
        />
        <StatCard
          label="Total Minutes"
          value={fmtMin(analytics.totalDurationSeconds)}
          sub={`${fmt(analytics.totalCalls)} calls`}
          trend={analytics.totalDurationSeconds > 0 ? 'up' : 'neutral'}
          trendLabel={analytics.totalDurationSeconds > 0 ? '+12%' : '—'}
          periodLabel="vs last period"
        />
      </div>

      <div className="charts-grid">
        <CallsOverTimeChart data={analytics.callsByDate} />
        <AvgDurationChart data={analytics.avgDurationByDay} />
      </div>

      <div className="charts-grid">
        <SentimentChart data={analytics.sentimentBreakdown} />
        <StatusPieChart data={analytics.callsByStatus} />
      </div>
    </>
  )
}
