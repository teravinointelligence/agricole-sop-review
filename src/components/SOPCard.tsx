import Link from 'next/link'
import { Badge, BadgeVariant } from './ui/Badge'
import { SOP, SOPStatus, STATUS_CONFIG } from '@/lib/constants'

const STATUS_BADGE: Record<SOPStatus, BadgeVariant> = {
  draft:          'neutral',
  pending_review: 'warning',
  pending_area:   'warning',
  pending_ops:    'warning',
  pending_dir:    'warning',
  approved:       'success',
  rejected:       'danger',
}

const STATUS_ACCENT: Record<SOPStatus, string> = {
  draft:          'border-l-ds-neutral-mid',
  pending_review: 'border-l-ds-warning-mid',
  pending_area:   'border-l-ds-warning-mid',
  pending_ops:    'border-l-ds-warning-mid',
  pending_dir:    'border-l-ds-warning',
  approved:       'border-l-ds-success',
  rejected:       'border-l-ds-danger-mid',
}

interface Props {
  sop: SOP
  authorTitle?: string
}

export default function SOPCard({ sop, authorTitle }: Props) {
  const approvals = sop.approvals || []

  return (
    <Link href={`/sops/${sop.id}`}>
      <div
        className={`bg-ds-card rounded-ds-lg border border-ds-line border-l-[3px] ${STATUS_ACCENT[sop.status]} px-4 py-3 hover:border-ds-line-hover transition-colors font-ds-sans`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-ds-14 font-medium text-ds-text-1 truncate">{sop.title}</h3>
            <p className="text-ds-11 text-ds-text-3 font-normal mt-0.5">{sop.department}</p>
          </div>
          <Badge variant={STATUS_BADGE[sop.status]}>
            {STATUS_CONFIG[sop.status].label}
          </Badge>
        </div>

        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-ds-line">
          <div className="flex items-center gap-3 text-ds-11 text-ds-text-3 font-normal">
            <span className="font-ds-mono">v{sop.version}</span>
            <span className="hidden sm:inline">{authorTitle || '—'}</span>
            <span>
              {new Date(sop.updated_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}
            </span>
          </div>

          {/* Approval steps */}
          <div className="flex gap-1">
            {[1, 2, 3].map(level => {
              const approval = approvals.find((a: { level: number; status: string }) => a.level === level)
              const s = approval?.status
              return (
                <div
                  key={level}
                  className={`w-5 h-5 rounded-ds-sm text-ds-10 flex items-center justify-center border font-medium ${
                    s === 'approved'
                      ? 'bg-ds-success-bg border-ds-success text-ds-success'
                      : s === 'rejected'
                      ? 'bg-ds-danger-bg border-ds-danger-mid text-ds-danger'
                      : 'bg-ds-secondary border-ds-line text-ds-text-3 font-normal'
                  }`}
                >
                  {s === 'approved' ? '✓' : s === 'rejected' ? '✗' : level}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </Link>
  )
}
