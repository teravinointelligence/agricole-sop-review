interface TrendProps {
  value: number
  direction: 'up' | 'down' | 'neutral'
  label?: string
}

export type StatCardAccent = 'success' | 'warning' | 'danger'

interface StatCardProps {
  label: string
  value: string | number
  trend?: TrendProps
  context?: string
  accent?: StatCardAccent
}

const ACCENT_BORDER: Record<StatCardAccent, string> = {
  success: 'border-l-ds-success',
  warning: 'border-l-ds-warning',
  danger:  'border-l-ds-danger',
}

const TREND_COLOR: Record<'up' | 'down' | 'neutral', string> = {
  up:      'text-ds-success',
  down:    'text-ds-danger',
  neutral: 'text-ds-text-3',
}

const TREND_ICON: Record<'up' | 'down' | 'neutral', string> = {
  up:      '↑',
  down:    '↓',
  neutral: '→',
}

export function StatCard({ label, value, trend, context, accent }: StatCardProps) {
  const accentClass = accent
    ? `border-l-[3px] ${ACCENT_BORDER[accent]}`
    : 'border-l-transparent border-l-[3px]'

  return (
    <div
      className={`bg-ds-card rounded-ds-lg px-4 py-3.5 border border-ds-line ${accentClass} font-ds-sans`}
    >
      <p className="text-ds-11 text-ds-text-2 font-normal leading-none mb-2">{label}</p>

      <p className="text-ds-22 text-ds-text-1 font-medium leading-none">{value}</p>

      {trend && (
        <div className="flex items-center gap-1 mt-2">
          <span className={`text-ds-11 font-medium ${TREND_COLOR[trend.direction]}`}>
            {TREND_ICON[trend.direction]} {Math.abs(trend.value)}%
          </span>
          {trend.label && (
            <span className="text-ds-11 text-ds-text-3 font-normal">{trend.label}</span>
          )}
        </div>
      )}

      {context && (
        <p className="text-ds-11 text-ds-text-3 font-normal mt-1">{context}</p>
      )}
    </div>
  )
}
