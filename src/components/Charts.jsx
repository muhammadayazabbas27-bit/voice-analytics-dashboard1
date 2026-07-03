import {
  LineChart, Line, BarChart, Bar,
  PieChart, Pie, Cell, Tooltip,
  XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend,
} from 'recharts'

const PURPLE = '#7C3AED'
const PURPLE_LIGHT = '#A78BFA'
const TEAL = '#06B6D4'
const GREEN = '#10B981'
const RED = '#EF4444'
const AMBER = '#F59E0B'
const GRAY = '#6B7280'

const TOOLTIP_STYLE = {
  backgroundColor: '#1F2937',
  border: '1px solid #374151',
  borderRadius: '8px',
  color: '#F9FAFB',
  fontSize: '0.78rem',
  fontFamily: "'Inter', sans-serif",
  padding: '8px 12px',
  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
}

function CenterLabel({ cx, cy, inner, outer, value }) {
  return (
    <text
      x={cx}
      y={cy}
      textAnchor="middle"
      dominantBaseline="middle"
      fill="var(--c-text-1)"
      fontSize={20}
      fontWeight={700}
      fontFamily="'Inter', sans-serif"
    >
      {value}%
    </text>
  )
}

export function CallsOverTimeChart({ data }) {
  return (
    <div className="chart-card">
      <div className="chart-card__header">
        <span className="chart-card__title">Calls Over Time</span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" strokeOpacity={0.5} />
          <XAxis
            dataKey="date"
            tick={{ fill: 'var(--c-text-3)', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: 'var(--c-border)' }}
          />
          <YAxis
            tick={{ fill: 'var(--c-text-3)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={36}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend
            wrapperStyle={{ fontSize: '0.75rem', color: 'var(--c-text-2)' }}
          />
          <Line
            type="monotone"
            dataKey="vapi"
            stroke={PURPLE}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: PURPLE }}
            name="VAPI"
          />
          <Line
            type="monotone"
            dataKey="retell"
            stroke={TEAL}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: TEAL }}
            name="Retell"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

const STATUS_COLORS = { ended: GREEN, failed: RED, error: RED, unknown: GRAY }

function DonutTooltip({ active, payload, colorMap }) {
  if (!active || !payload || !payload[0]) return null
  const entry = payload[0]
  const bg = colorMap[entry.name] || GRAY
  return (
    <div style={{
      background: bg,
      borderRadius: '8px',
      padding: '8px 12px',
      color: '#FFFFFF',
      fontSize: '0.78rem',
      fontFamily: "'Inter', sans-serif",
      boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    }}>
      <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{entry.name}</span>
      <span style={{ opacity: 0.9 }}>{entry.value}</span>
    </div>
  )
}

export function StatusPieChart({ data = [] }) {
  const total = data.reduce((s, d) => s + d.count, 0)
  const endedCount = data.find((d) => d.status === 'ended')?.count ?? 0
  const successRate = total > 0 ? Math.round((endedCount / total) * 100) : 0

  return (
    <div className="chart-card">
      <div className="chart-card__header">
        <span className="chart-card__title">End-of-Call Outcome</span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="status"
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={90}
            paddingAngle={3}
          >
            {data.map((entry, i) => (
              <Cell key={i} fill={STATUS_COLORS[entry.status] ?? AMBER} />
            ))}
          </Pie>
          <Tooltip content={<DonutTooltip colorMap={STATUS_COLORS} />} />
          <Legend
            wrapperStyle={{ fontSize: '0.75rem', color: 'var(--c-text-2)' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

export function AvgDurationChart({ data }) {
  return (
    <div className="chart-card">
      <div className="chart-card__header">
        <span className="chart-card__title">Avg Duration / Day (sec)</span>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} barCategoryGap="20%">
          <CartesianGrid strokeDasharray="3 3" stroke="var(--c-border)" strokeOpacity={0.5} vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: 'var(--c-text-3)', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: 'var(--c-border)' }}
          />
          <YAxis
            tick={{ fill: 'var(--c-text-3)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="avgDuration" fill={PURPLE} radius={[4, 4, 0, 0]} name="Avg Dur (s)" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

const SENTIMENT_COLORS = { Positive: GREEN, Neutral: AMBER, Negative: RED }

export function SentimentChart({ data = {} }) {
  const pieData = Object.entries(data)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }))

  const total = pieData.reduce((s, d) => s + d.value, 0)

  const top = pieData.reduce((a, b) => (a.value > b.value ? a : b), pieData[0])
  const topPct = total > 0 ? Math.round((top.value / total) * 100) : 0

  if (pieData.length === 0) {
    return (
      <div className="chart-card">
        <div className="chart-card__header">
          <span className="chart-card__title">Call Mood</span>
        </div>
        <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
          <div className="empty-state__sub">No mood data</div>
        </div>
      </div>
    )
  }

  return (
    <div className="chart-card">
      <div className="chart-card__header">
        <span className="chart-card__title">Call Mood</span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie
            data={pieData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={3}
          >
            {pieData.map((entry, i) => (
              <Cell key={i} fill={SENTIMENT_COLORS[entry.name] ?? PURPLE} />
            ))}
          </Pie>
          <Tooltip content={<DonutTooltip colorMap={SENTIMENT_COLORS} />} />
          <Legend wrapperStyle={{ fontSize: '0.75rem', color: 'var(--c-text-2)' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
