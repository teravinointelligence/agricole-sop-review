import { SOP } from '@/lib/constants'

export default function StatsGrid({ sops }: { sops: SOP[] }) {
  const total = sops.length
  const inReview = sops.filter(s => ['pending_area', 'pending_ops', 'pending_dir'].includes(s.status)).length
  const approved = sops.filter(s => s.status === 'approved').length
  const rejected = sops.filter(s => s.status === 'rejected').length

  const stats = [
    { label: 'Total SOPs', value: total, icon: '📋', bg: 'bg-white' },
    { label: 'En Revisión', value: inReview, icon: '🔍', bg: 'bg-agricole-amber-bg' },
    { label: 'Aprobados', value: approved, icon: '✅', bg: 'bg-agricole-green-bg' },
    { label: 'Rechazados', value: rejected, icon: '❌', bg: 'bg-agricole-red-bg' },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map(s => (
        <div key={s.label} className={`${s.bg} rounded-xl p-3 sm:p-4 border border-agricole-beige`}>
          <div className="text-xl sm:text-2xl mb-1">{s.icon}</div>
          <div className="text-xl sm:text-2xl font-bold text-agricole-brown">{s.value}</div>
          <div className="text-xs text-agricole-gray-warm">{s.label}</div>
        </div>
      ))}
    </div>
  )
}
