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
    if (approval) return approval.status
    const levelConfig = LEVELS.find(l => l.level === level)!
    if (status === levelConfig.pendingStatus) return 'current'
    return 'pending'
  }

  return (
    <div className="flex items-start gap-0 w-full justify-between sm:justify-center sm:gap-0 font-ds-sans">
      {LEVELS.map((lvl, i) => {
        const state = getNodeState(lvl.level)
        const approval = approvals.find(a => a.level === lvl.level)
        return (
          <div key={lvl.level} className="flex items-center flex-1 sm:flex-none">
            {i > 0 && (
              <div className={`flex-1 sm:w-10 lg:w-14 h-px ${
                state === 'approved' ? 'bg-ds-success-mid' : 'bg-ds-line'
              }`} />
            )}
            <div className="flex flex-col items-center gap-1.5">
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-ds-12 font-medium border-2 transition-all ${
                  state === 'approved'
                    ? 'bg-ds-success-bg border-ds-success-mid text-ds-success'
                    : state === 'rejected'
                    ? 'bg-ds-danger-bg border-ds-danger-mid text-ds-danger'
                    : state === 'current'
                    ? 'bg-ds-warning-bg border-ds-warning-mid text-ds-warning animate-pulse-glow'
                    : 'bg-ds-secondary border-ds-line text-ds-text-3'
                }`}
              >
                {state === 'approved' ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                ) : state === 'rejected' ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : state === 'current' ? (
                  <span className="tracking-widest text-ds-10">···</span>
                ) : (
                  lvl.level
                )}
              </div>
              <span className="text-ds-10 text-ds-text-3 text-center w-[64px] sm:max-w-[80px] leading-tight font-normal">
                {lvl.label}
              </span>
              {approval && (
                <span className="text-ds-10 text-ds-text-3 font-normal">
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
