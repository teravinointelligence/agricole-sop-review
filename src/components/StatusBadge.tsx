import { Badge, BadgeVariant } from './ui/Badge'
import { STATUS_CONFIG, SOPStatus } from '@/lib/constants'

const STATUS_TO_VARIANT: Record<SOPStatus, BadgeVariant> = {
  draft:          'neutral',
  pending_review: 'warning',
  pending_area:   'warning',
  pending_ops:    'warning',
  pending_dir:    'warning',
  approved:       'success',
  rejected:       'danger',
}

export default function StatusBadge({ status }: { status: SOPStatus }) {
  return (
    <Badge variant={STATUS_TO_VARIANT[status]}>
      {STATUS_CONFIG[status].label}
    </Badge>
  )
}
