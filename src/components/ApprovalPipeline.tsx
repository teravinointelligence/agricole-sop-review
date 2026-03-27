import { Approval, SOPStatus } from '@/lib/constants'

const LEVELS = [
  { level: 1, label: 'Gerente de Área', pendingStatus: 'pending_area' },
  { level: 2, label: 'Gerente Operaciones', pendingStatus: 'pending_ops' },
  { level: 3, label: 'Dirección General', pendingStatus: 'pending_dir' },
]

interface Props {
  approvals: Approval[]
  status: SOPStatus
}

export default function ApprovalPipeline({ approvals, status }: Props) {
  function getNodeState(level: number) {
    const approval = approvals.find(a => a.level === level)
    if (approval) return approval.status // 'approved' | 'rejected'

    const levelConfig = LEVELS.find(l => l.level === level)!
    if (status === levelConfig.pendingStatus) return 'current'
    return 'pending'
  }

  return (
    <div className="flex items-center gap-0">
      {LEVELS.map((lvl, i) => {
        const state = getNodeState(lvl.level)
        const approval = approvals.find(a => a.level === lvl.level)
        return (
          <div key={lvl.level} className="flex items-center">
            {i > 0 && (
              <div className={`w-8 sm:w-12 h-0.5 ${
                state === 'approved' || state === 'rejected' ? 'bg-agricole-olive' : 'bg-agricole-beige'
              }`} />
            )}
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold border-2 transition-all ${
                  state === 'approved'
                    ? 'bg-agricole-green-bg border-green-600 text-green-700'
                    : state === 'rejected'
                    ? 'bg-agricole-red-bg border-red-500 text-red-600'
                    : state === 'current'
                    ? 'bg-agricole-amber-bg border-yellow-500 text-yellow-700 animate-pulse-glow'
                    : 'bg-gray-50 border-agricole-beige text-agricole-gray-warm'
                }`}
              >
                {state === 'approved' ? '✓' : state === 'rejected' ? '✗' : state === 'current' ? '…' : lvl.level}
              </div>
              <span className="text-[9px] sm:text-[10px] text-agricole-gray-warm text-center max-w-[60px] sm:max-w-[80px] leading-tight">
                {lvl.label}
              </span>
              {approval && (
                <span className="text-[9px] text-agricole-gray-warm">
                  {new Date(approval.created_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
