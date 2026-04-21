'use client'

import { SOP, User, getStatusBucket } from '@/lib/constants'
import DeptCard from './DeptCard'

interface DeptStats {
  total: number
  listos: number
  porRevisar: number
  borradores: number
}

interface Props {
  sops: SOP[]
  users: Record<string, User>
  selectedDept: string | null
  onSelectDept: (dept: string | null) => void
  filter: 'all' | 'pending' | 'complete' | 'drafts'
  sortByPending: boolean
}

function computeDeptStats(sops: SOP[]): Record<string, DeptStats> {
  const map: Record<string, DeptStats> = {}
  for (const s of sops) {
    if (!s.department) continue
    if (!map[s.department]) map[s.department] = { total: 0, listos: 0, porRevisar: 0, borradores: 0 }
    const bucket = getStatusBucket(s.status)
    map[s.department].total++
    if (bucket === 'listo') map[s.department].listos++
    else if (bucket === 'por_revisar') map[s.department].porRevisar++
    else map[s.department].borradores++
  }
  return map
}

function findReviewer(dept: string, users: Record<string, User>): User | null {
  for (const u of Object.values(users)) {
    if (u.role !== 'area_manager') continue
    if (u.department === dept) return u
    if (u.departments?.includes(dept)) return u
  }
  return null
}

export default function DepartmentGrid({ sops, users, selectedDept, onSelectDept, filter, sortByPending }: Props) {
  const stats = computeDeptStats(sops)

  let entries = Object.entries(stats)

  // Apply filter
  entries = entries.filter(([, s]) => {
    if (filter === 'pending')  return s.porRevisar > 0
    if (filter === 'complete') return s.total > 0 && s.listos === s.total
    if (filter === 'drafts')   return s.borradores > 0
    return true
  })

  // Sort
  entries.sort(([a, sa], [b, sb]) => {
    if (sortByPending) {
      if (sb.porRevisar !== sa.porRevisar) return sb.porRevisar - sa.porRevisar
    }
    return a.localeCompare(b, 'es')
  })

  if (entries.length === 0) {
    return (
      <div className="py-12 text-center text-[13px] text-agri-ink-3 bg-white border border-agri-line rounded-[4px]">
        No hay departamentos que coincidan con el filtro.
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 xs:grid-cols-2 agri-md:grid-cols-3 agri-lg:grid-cols-4 3xl:grid-cols-5 gap-3">
      {entries.map(([dept, s]) => (
        <DeptCard
          key={dept}
          dept={dept}
          stats={s}
          reviewer={findReviewer(dept, users)}
          selected={selectedDept === dept}
          onClick={() => onSelectDept(selectedDept === dept ? null : dept)}
        />
      ))}
    </div>
  )
}
