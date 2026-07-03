export default function StatCard({ label, value, trend, trendLabel, sub, periodLabel }) {
  const trendCls = trend === 'up' ? 'stat-card__trend--up'
    : trend === 'down' ? 'stat-card__trend--down'
    : 'stat-card__trend--neutral'

  const trendArrow = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'

  return (
    <div className="stat-card">
      <div className="stat-card__header">
        <span className="stat-card__label">{label}</span>
        {trendLabel && (
          <span className={`stat-card__trend ${trendCls}`}>
            {trendArrow} {trendLabel}
          </span>
        )}
      </div>
      <span className="stat-card__value">{value}</span>
      {sub && <span className="stat-card__sub">{sub}</span>}
      {periodLabel && <div className="stat-card__period">{periodLabel}</div>}
    </div>
  )
}
