import { STATUS_CONFIG, SOPStatus } from '@/lib/constants'

export default function StatusBadge({ status }: { status: SOPStatus }) {
  const config = STATUS_CONFIG[status]
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${config.color}`}>
      <span>{config.icon}</span>
      {config.label}
    </span>
  )
}
