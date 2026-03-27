import Link from 'next/link'
import StatusBadge from './StatusBadge'
import { SOP, STATUS_BORDER_COLORS, Approval } from '@/lib/constants'

interface Props {
  sop: SOP
  authorTitle?: string
}

export default function SOPCard({ sop, authorTitle }: Props) {
  const borderColor = STATUS_BORDER_COLORS[sop.status]
  const approvals = sop.approvals || []

  return (
    <Link href={`/sops/${sop.id}`}>
      <div className={`bg-white rounded-xl border border-agricole-beige border-l-4 ${borderColor} p-3 sm:p-4 hover:shadow-md transition-shadow cursor-pointer`}>
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-agricole-brown text-xs sm:text-sm truncate">{sop.title}</h3>
            <p className="text-[10px] sm:text-xs text-agricole-gray-warm mt-0.5">{sop.department}</p>
          </div>
          <StatusBadge status={sop.status} />
        </div>

        <div className="flex items-center justify-between mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-agricole-beige">
          <div className="flex items-center gap-1.5 sm:gap-3 text-[10px] sm:text-xs text-agricole-gray-warm flex-wrap">
            <span>v{sop.version}</span>
            <span className="hidden sm:inline">{authorTitle || 'Sin autor'}</span>
            <span>{new Date(sop.updated_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}</span>
          </div>

          {/* Approval indicators */}
          <div className="flex gap-0.5 sm:gap-1 shrink-0">
            {[1, 2, 3].map(level => {
              const approval = approvals.find(a => a.level === level)
              return (
                <div
                  key={level}
                  className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full text-[9px] sm:text-[10px] flex items-center justify-center border ${
                    approval?.status === 'approved'
                      ? 'bg-green-100 border-green-500 text-green-700'
                      : approval?.status === 'rejected'
                      ? 'bg-red-100 border-red-500 text-red-600'
                      : 'bg-gray-50 border-agricole-beige text-agricole-gray-warm'
                  }`}
                >
                  {approval?.status === 'approved' ? '✓' : approval?.status === 'rejected' ? '✗' : level}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </Link>
  )
}
