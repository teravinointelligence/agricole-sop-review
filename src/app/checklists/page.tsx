'use client'

import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useUser } from '@/components/UserProvider'
import Header from '@/components/Header'

interface Checklist {
  id: string
  title: string
  area: string
  department: string
  item_count: number
  today_completion: { completed_by: string; completed_at: string } | null
}

// Colores de acento por departamento
const DEPT_COLORS: Record<string, string> = {
  'Tienda Suc Pescadero':        '#F5C842',
  'Administrativas de Operación':'#4A90E2',
  'Productivas':                 '#E07B3F',
  'Cocina del Campo':            '#E84855',
  'Servicio Interno':            '#9B59B6',
  'Recursos Humanos':            '#10B981',
}

function getDeptColor(dept: string): string {
  return DEPT_COLORS[dept] ?? '#52B788'
}

export default function ChecklistsPage() {
  const { user, loading: userLoading } = useUser()
  const router = useRouter()
  const [checklists, setChecklists] = useState<Checklist[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDept, setSelectedDept] = useState('')

  const isAdminRole = user?.role === 'direction' || user?.role === 'ops_manager'

  // Departamentos permitidos para este usuario
  const allowedDepts = useMemo(() => {
    if (!user || isAdminRole) return null
    if (user.departments?.length) return user.departments
    if (user.department) return [user.department]
    return null
  }, [user, isAdminRole])

  useEffect(() => {
    if (userLoading) return
    if (!user) { router.push('/login'); return }
    fetchChecklists()
  }, [user, userLoading])

  async function fetchChecklists() {
    setLoading(true)
    try {
      const res = await fetch('/api/checklists')
      const data = await res.json()
      if (Array.isArray(data)) setChecklists(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Checklists visibles según rol
  const visibleChecklists = useMemo(
    () => allowedDepts ? checklists.filter(cl => allowedDepts.includes(cl.department)) : checklists,
    [checklists, allowedDepts]
  )

  const grouped = useMemo(() => {
    const filtered = selectedDept
      ? visibleChecklists.filter(cl => cl.department === selectedDept)
      : visibleChecklists
    const depts = new Map<string, Map<string, Checklist[]>>()
    for (const cl of filtered) {
      if (!depts.has(cl.department)) depts.set(cl.department, new Map())
      const areas = depts.get(cl.department)!
      if (!areas.has(cl.area)) areas.set(cl.area, [])
      areas.get(cl.area)!.push(cl)
    }
    return depts
  }, [checklists, selectedDept])

  const allDepts = useMemo(
    () => Array.from(new Set(visibleChecklists.map(cl => cl.department))).sort(),
    [visibleChecklists]
  )

  if (!user) return null

  return (
    <div className="min-h-screen bg-ds-page">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5 font-ds-sans">

        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-ds-17 font-medium text-ds-text-1">Checklists</h2>
            <p className="text-ds-12 text-ds-text-3 font-normal mt-0.5">
              {visibleChecklists.length} checklist{visibleChecklists.length !== 1 ? 's' : ''} disponible{visibleChecklists.length !== 1 ? 's' : ''}
            </p>
          </div>
          <select
            value={selectedDept}
            onChange={e => setSelectedDept(e.target.value)}
            className="text-ds-12 border border-ds-line rounded-ds-md px-3 py-1.5 bg-ds-card text-ds-text-2 focus:outline-none focus:border-ds-line-hover w-full sm:w-auto"
          >
            <option value="">Todos los departamentos</option>
            {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        {/* Content */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-ds-card rounded-ds-lg border border-ds-line p-5 animate-pulse">
                <div className="h-3.5 bg-ds-secondary rounded w-1/3 mb-2.5" />
                <div className="h-3 bg-ds-secondary rounded w-1/5" />
              </div>
            ))}
          </div>
        ) : checklists.length === 0 ? (
          <div className="py-16 text-center bg-ds-card rounded-ds-lg border border-ds-line">
            <p className="text-ds-13 text-ds-text-3">No hay checklists disponibles</p>
          </div>
        ) : grouped.size === 0 ? (
          <div className="py-16 text-center bg-ds-card rounded-ds-lg border border-ds-line">
            <p className="text-ds-13 text-ds-text-3">No hay checklists en este departamento</p>
          </div>
        ) : (
          <div className="space-y-4">
            {Array.from(grouped.entries()).map(([deptName, areas]) => {
              const color = getDeptColor(deptName)
              const totalCls = Array.from(areas.values()).reduce((s, a) => s + a.length, 0)
              const completedToday = Array.from(areas.values()).reduce(
                (s, a) => s + a.filter(cl => !!cl.today_completion).length, 0
              )
              const allDone = completedToday === totalCls && totalCls > 0

              return (
                <div key={deptName} className="bg-ds-card rounded-ds-lg border border-ds-line overflow-hidden">
                  {/* Dept header */}
                  <div className="px-4 py-3 flex items-center justify-between border-b border-ds-line">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-1 self-stretch rounded-full shrink-0"
                        style={{ backgroundColor: color, minHeight: '20px' }}
                      />
                      <div>
                        <p className="text-ds-13 font-medium text-ds-text-1">{deptName}</p>
                        <p className="text-ds-11 text-ds-text-3 font-normal">
                          {areas.size} área{areas.size !== 1 ? 's' : ''} · {totalCls} checklist{totalCls !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    {allDone ? (
                      <span className="text-ds-11 font-medium text-ds-success bg-ds-success-bg px-2.5 py-1 rounded-ds-pill">
                        Completo
                      </span>
                    ) : (
                      <span className="text-ds-11 font-normal text-ds-text-3">
                        {completedToday}/{totalCls}
                      </span>
                    )}
                  </div>

                  {/* Areas */}
                  <div className="divide-y divide-ds-line/60">
                    {Array.from(areas.entries()).map(([area, cls]) => {
                      const areaCompleted = cls.filter(cl => !!cl.today_completion).length
                      return (
                        <div key={area} className="px-4 py-3.5">
                          <div className="flex items-center justify-between mb-2.5">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: color }}
                              />
                              <span className="text-ds-13 font-medium text-ds-text-1">{area}</span>
                              <span className="text-ds-11 text-ds-text-3 font-normal">({cls.length})</span>
                            </div>
                            {areaCompleted === cls.length && cls.length > 0 ? (
                              <span className="text-ds-11 font-medium text-ds-success">Listo</span>
                            ) : (
                              <span className="text-ds-11 text-ds-text-3">{areaCompleted}/{cls.length}</span>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-1.5">
                            {cls.map(cl => {
                              const done = !!cl.today_completion
                              return (
                                <Link
                                  key={cl.id}
                                  href={`/checklists/${cl.id}`}
                                  className={`relative rounded-ds-md border px-3.5 py-2.5 transition-colors flex items-start justify-between gap-2 ${
                                    done
                                      ? 'bg-ds-success-bg border-ds-success/30 hover:border-ds-success/50'
                                      : 'bg-ds-card border-ds-line hover:border-ds-line-hover'
                                  }`}
                                >
                                  <div
                                    className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-ds-md"
                                    style={{ backgroundColor: done ? '#63991C' : color }}
                                  />
                                  <div className="flex-1 min-w-0 pl-1">
                                    <p className="text-ds-13 font-medium text-ds-text-1 truncate">{cl.title}</p>
                                    <p className="text-ds-11 text-ds-text-3 font-normal mt-0.5">{cl.item_count ?? 0} items</p>
                                  </div>
                                  {done ? (
                                    <span className="shrink-0 w-5 h-5 rounded-ds-pill bg-ds-success-bg flex items-center justify-center">
                                      <svg className="w-3 h-3 text-ds-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                      </svg>
                                    </span>
                                  ) : (
                                    <span className="shrink-0 w-5 h-5 rounded-ds-pill bg-ds-warning-bg flex items-center justify-center text-ds-10">
                                      ·
                                    </span>
                                  )}
                                </Link>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
