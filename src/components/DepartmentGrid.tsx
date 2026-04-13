'use client'

import { SOP } from '@/lib/constants'

const DEPT_ICONS: Record<string, string> = {
  'Administración': '🏢',
  'Almacén': '📦',
  'Atención al Cliente': '🍽️',
  'Bar y Cafetería': '🍸',
  'Calidad': '🔬',
  'Cocina del Campo': '👨‍🍳',
  'Compras': '🛒',
  'Finanzas y Contabilidad': '💰',
  'Legal': '⚖️',
  'Logística y Almacén': '🚛',
  'Mantenimiento': '🔧',
  'Marketing': '📣',
  'Operaciones': '⚙️',
  'Producción': '🏭',
  'Recursos Humanos': '👥',
  'Seguridad e Higiene': '🛡️',
  'Tecnología - TI': '💻',
  'Tienda': '🏪',
  'Ventas y Comercial': '📈',
}

interface Props {
  sops: SOP[]
  selectedDept: string | null
  onSelectDept: (dept: string | null) => void
  userDepartment?: string | null
  isAdmin?: boolean
}

export default function DepartmentGrid({ sops, selectedDept, onSelectDept, userDepartment, isAdmin }: Props) {
  // Group SOPs by department
  const deptMap: Record<string, { total: number; pending: number; approved: number; rejected: number }> = {}

  sops.forEach(s => {
    const dept = s.department
    if (!deptMap[dept]) deptMap[dept] = { total: 0, pending: 0, approved: 0, rejected: 0 }
    deptMap[dept].total++
    if (['pending_area', 'pending_ops', 'pending_dir', 'pending_review'].includes(s.status)) {
      deptMap[dept].pending++
    }
    if (s.status === 'approved') deptMap[dept].approved++
    if (s.status === 'rejected') deptMap[dept].rejected++
  })

  const allDepartments = Object.entries(deptMap).sort(([a], [b]) => a.localeCompare(b))

  // Non-admin users only see their own department
  const departments = (!isAdmin && userDepartment)
    ? allDepartments.filter(([dept]) => dept === userDepartment)
    : allDepartments

  // Summary stats
  const totalSops = sops.length
  const totalPending = sops.filter(s => ['pending_area', 'pending_ops', 'pending_dir'].includes(s.status)).length
  const totalApproved = sops.filter(s => s.status === 'approved').length

  return (
    <div className="space-y-4">
      {/* Summary row */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="bg-white rounded-xl p-2 sm:p-3 border border-agricole-beige text-center">
          <div className="text-xl sm:text-2xl font-bold text-agricole-brown">{totalSops}</div>
          <div className="text-[10px] sm:text-xs text-agricole-gray-warm">Total SOPs</div>
        </div>
        <div className="bg-agricole-amber-bg rounded-xl p-2 sm:p-3 border border-agricole-beige text-center">
          <div className="text-xl sm:text-2xl font-bold text-agricole-brown">{totalPending}</div>
          <div className="text-[10px] sm:text-xs text-agricole-gray-warm">En Revisión</div>
        </div>
        <div className="bg-agricole-green-bg rounded-xl p-2 sm:p-3 border border-agricole-beige text-center">
          <div className="text-xl sm:text-2xl font-bold text-agricole-brown">{totalApproved}</div>
          <div className="text-[10px] sm:text-xs text-agricole-gray-warm">Aprobados</div>
        </div>
      </div>

      {/* Department cards grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-agricole-brown">Departamentos</h3>
          {selectedDept && isAdmin && (
            <button
              onClick={() => onSelectDept(null)}
              className="text-xs text-agricole-olive hover:underline"
            >
              ← Ver todos
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3">
          {departments.map(([dept, stats]) => {
            const isSelected = selectedDept === dept
            const icon = DEPT_ICONS[dept] || '📁'

            return (
              <button
                key={dept}
                onClick={() => onSelectDept(isSelected ? null : dept)}
                className={`relative p-3 sm:p-4 rounded-xl border text-left transition-all hover:shadow-md group ${
                  isSelected
                    ? 'border-agricole-olive bg-agricole-olive/5 shadow-md ring-2 ring-agricole-olive/20'
                    : 'border-agricole-beige bg-white hover:border-agricole-olive/50'
                }`}
              >
                {/* Notification bell for pending */}
                {stats.pending > 0 && (
                  <div className="absolute -top-2 -right-2 flex items-center gap-0.5 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                    {stats.pending}
                  </div>
                )}

                {/* Icon */}
                <div className="text-2xl mb-2">{icon}</div>

                {/* Name */}
                <div className="text-xs font-medium text-agricole-brown leading-tight mb-2 line-clamp-2">
                  {dept}
                </div>

                {/* Stats row */}
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-agricole-brown">{stats.total}</span>
                  <span className="text-[10px] text-agricole-gray-warm">SOPs</span>
                </div>

                {/* Status bar */}
                {stats.total > 0 && (
                  <div className="flex gap-0.5 mt-2 h-1.5 rounded-full overflow-hidden">
                    {stats.approved > 0 && (
                      <div
                        className="bg-green-500 rounded-full"
                        style={{ width: `${(stats.approved / stats.total) * 100}%` }}
                        title={`${stats.approved} aprobados`}
                      />
                    )}
                    {stats.pending > 0 && (
                      <div
                        className="bg-yellow-500 rounded-full"
                        style={{ width: `${(stats.pending / stats.total) * 100}%` }}
                        title={`${stats.pending} pendientes`}
                      />
                    )}
                    {stats.rejected > 0 && (
                      <div
                        className="bg-red-500 rounded-full"
                        style={{ width: `${(stats.rejected / stats.total) * 100}%` }}
                        title={`${stats.rejected} rechazados`}
                      />
                    )}
                    {(stats.total - stats.approved - stats.pending - stats.rejected) > 0 && (
                      <div
                        className="bg-gray-300 rounded-full"
                        style={{ width: `${((stats.total - stats.approved - stats.pending - stats.rejected) / stats.total) * 100}%` }}
                      />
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
