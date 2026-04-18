'use client'

import { SOP } from '@/lib/constants'
import { StatCard } from './ui/StatCard'

interface Props {
  sops: SOP[]
  selectedDept: string | null
  onSelectDept: (dept: string | null) => void
  userDepartment?: string | null
  isAdmin?: boolean
}

export default function DepartmentGrid({ sops, selectedDept, onSelectDept, userDepartment, isAdmin }: Props) {
  const deptMap: Record<string, { total: number; pending: number; approved: number; rejected: number }> = {}

  sops.forEach(s => {
    const d = s.department
    if (!deptMap[d]) deptMap[d] = { total: 0, pending: 0, approved: 0, rejected: 0 }
    deptMap[d].total++
    if (['pending_area', 'pending_ops', 'pending_dir', 'pending_review'].includes(s.status)) deptMap[d].pending++
    if (s.status === 'approved') deptMap[d].approved++
    if (s.status === 'rejected') deptMap[d].rejected++
  })

  const allDepts = Object.entries(deptMap).sort(([a], [b]) => a.localeCompare(b))
  const departments = (!isAdmin && userDepartment)
    ? allDepts.filter(([d]) => d === userDepartment)
    : allDepts

  const totalSops     = sops.length
  const totalPending  = sops.filter(s => ['pending_area', 'pending_ops', 'pending_dir'].includes(s.status)).length
  const totalApproved = sops.filter(s => s.status === 'approved').length

  return (
    <div className="space-y-5 font-ds-sans">
      {/* KPI row */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <StatCard label="Total SOPs" value={totalSops} />
        <StatCard
          label="En revisión"
          value={totalPending}
          accent={totalPending > 0 ? 'warning' : undefined}
        />
        <StatCard
          label="Aprobados"
          value={totalApproved}
          accent={totalApproved > 0 ? 'success' : undefined}
        />
      </div>

      {/* Dept grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-ds-13 font-medium text-ds-text-1">Departamentos</span>
          {selectedDept && isAdmin && (
            <button
              onClick={() => onSelectDept(null)}
              className="text-ds-12 text-ds-text-3 hover:text-ds-text-1 transition-colors font-normal"
            >
              ← Ver todos
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
          {departments.map(([dept, stats]) => {
            const isSelected = selectedDept === dept
            const drafted = stats.total - stats.approved - stats.pending - stats.rejected

            return (
              <button
                key={dept}
                onClick={() => onSelectDept(isSelected ? null : dept)}
                className={`relative p-3 rounded-ds-lg border text-left transition-all ${
                  isSelected
                    ? 'border-ds-success bg-ds-success-bg'
                    : 'border-ds-line bg-ds-card hover:border-ds-line-hover'
                }`}
              >
                {/* Pending pill */}
                {stats.pending > 0 && (
                  <span className="absolute top-2 right-2 text-ds-10 font-medium text-ds-warning bg-ds-warning-bg px-1.5 py-0.5 rounded-ds-pill leading-none">
                    {stats.pending}
                  </span>
                )}

                <p className="text-ds-12 font-medium text-ds-text-1 leading-snug line-clamp-2 mb-2.5 pr-5">
                  {dept}
                </p>

                <div className="flex items-baseline gap-1">
                  <span className="text-ds-17 font-medium text-ds-text-1">{stats.total}</span>
                  <span className="text-ds-10 text-ds-text-3 font-normal">SOPs</span>
                </div>

                {/* Status bar */}
                {stats.total > 0 && (
                  <div className="flex mt-2.5 h-1 rounded-ds-pill overflow-hidden bg-ds-secondary">
                    {stats.approved > 0 && (
                      <div className="bg-ds-success" style={{ width: `${(stats.approved / stats.total) * 100}%` }} />
                    )}
                    {stats.pending > 0 && (
                      <div className="bg-ds-warning-mid" style={{ width: `${(stats.pending / stats.total) * 100}%` }} />
                    )}
                    {stats.rejected > 0 && (
                      <div className="bg-ds-danger-mid" style={{ width: `${(stats.rejected / stats.total) * 100}%` }} />
                    )}
                    {drafted > 0 && (
                      <div className="bg-ds-neutral-mid" style={{ width: `${(drafted / stats.total) * 100}%` }} />
                    )}
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
