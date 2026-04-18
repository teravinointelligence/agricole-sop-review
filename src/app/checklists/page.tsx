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

// Colores por departamento (mismos que agricole-sop-manager)
const DEPT_COLORS: Record<string, string> = {
  'Tienda Suc Pescadero': '#F5C842',
  'Administrativas de Operación': '#4A90E2',
  'Productivas': '#E07B3F',
  'Cocina del Campo': '#E84855',
  'Servicio Interno': '#9B59B6',
  'Recursos Humanos': '#10B981',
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
      console.error('Error fetching checklists:', err)
    } finally {
      setLoading(false)
    }
  }

  // Agrupar por departamento → área
  const grouped = useMemo(() => {
    const filtered = selectedDept
      ? checklists.filter((cl) => cl.department === selectedDept)
      : checklists

    const depts = new Map<string, Map<string, Checklist[]>>()
    for (const cl of filtered) {
      if (!depts.has(cl.department)) depts.set(cl.department, new Map())
      const areas = depts.get(cl.department)!
      if (!areas.has(cl.area)) areas.set(cl.area, [])
      areas.get(cl.area)!.push(cl)
    }
    return depts
  }, [checklists, selectedDept])

  const allDepts = useMemo(() => Array.from(new Set(checklists.map((cl) => cl.department))).sort(), [checklists])

  if (!user) return null

  return (
    <div className="min-h-screen bg-agricole-cream">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Título */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-serif text-agricole-brown">Checklists</h2>
            <p className="text-xs sm:text-sm text-agricole-gray-warm">
              {checklists.length} checklist{checklists.length !== 1 ? 's' : ''} disponible{checklists.length !== 1 ? 's' : ''}
            </p>
          </div>
          {/* Filtro de departamento */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3 py-2 rounded-lg border border-agricole-beige text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 w-full sm:w-auto"
          >
            <option value="">Todos los departamentos</option>
            {allDepts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        {/* Contenido */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-agricole-beige p-5 animate-pulse">
                <div className="h-4 bg-agricole-beige rounded w-1/3 mb-3" />
                <div className="h-3 bg-agricole-beige rounded w-1/4" />
              </div>
            ))}
          </div>
        ) : checklists.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-agricole-beige">
            <div className="text-4xl mb-3">📋</div>
            <p className="text-agricole-gray-warm">No hay checklists disponibles</p>
          </div>
        ) : grouped.size === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-agricole-beige">
            <div className="text-4xl mb-3">🔍</div>
            <p className="text-agricole-gray-warm">No hay checklists en este departamento</p>
          </div>
        ) : (
          <div className="space-y-5">
            {Array.from(grouped.entries()).map(([deptName, areas]) => {
              const color = getDeptColor(deptName)
              const totalCls = Array.from(areas.values()).reduce((s, a) => s + a.length, 0)
              const completedToday = Array.from(areas.values()).reduce(
                (s, a) => s + a.filter((cl) => !!cl.today_completion).length, 0
              )
              const allDone = completedToday === totalCls && totalCls > 0

              return (
                <div key={deptName} className="bg-white rounded-xl border border-agricole-beige overflow-hidden">
                  {/* Dept header */}
                  <div
                    className="px-5 py-4 flex items-center justify-between"
                    style={{ background: `linear-gradient(135deg, ${color}18, ${color}08)` }}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold text-white shrink-0"
                        style={{ backgroundColor: color }}
                      >
                        {deptName.charAt(0)}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-agricole-brown">{deptName}</h3>
                        <p className="text-xs text-agricole-gray-warm">
                          {areas.size} área{areas.size !== 1 ? 's' : ''} · {totalCls} checklist{totalCls !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    {allDone ? (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-green-100 text-green-700 font-medium shrink-0">
                        ✅ Todo completado
                      </span>
                    ) : (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-agricole-amber-bg text-agricole-amber-text font-medium shrink-0">
                        {completedToday}/{totalCls} hoy
                      </span>
                    )}
                  </div>

                  {/* Áreas */}
                  <div className="divide-y divide-agricole-beige/50">
                    {Array.from(areas.entries()).map(([area, cls]) => {
                      const areaCompleted = cls.filter((cl) => !!cl.today_completion).length
                      return (
                        <div key={area} className="px-5 py-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: color }}
                              />
                              <h4 className="text-sm font-semibold text-agricole-brown">{area}</h4>
                              <span className="text-xs text-agricole-gray-warm">({cls.length})</span>
                            </div>
                            {areaCompleted === cls.length && cls.length > 0 ? (
                              <span className="text-[10px] text-green-600 font-medium">✅ Listo</span>
                            ) : (
                              <span className="text-[10px] text-agricole-gray-warm">{areaCompleted}/{cls.length}</span>
                            )}
                          </div>

                          {/* Checklist cards */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                            {cls.map((cl) => {
                              const done = !!cl.today_completion
                              return (
                                <Link
                                  key={cl.id}
                                  href={`/checklists/${cl.id}`}
                                  className={`relative rounded-lg border px-4 py-3 transition-all hover:shadow-md flex items-start justify-between gap-2 ${
                                    done
                                      ? 'bg-green-50/60 border-green-200 hover:border-green-300'
                                      : 'bg-white border-agricole-beige hover:border-agricole-olive/50'
                                  }`}
                                >
                                  {/* Barra de color */}
                                  <div
                                    className="absolute left-0 top-0 bottom-0 w-1 rounded-l-lg"
                                    style={{ backgroundColor: done ? '#16a34a' : color }}
                                  />
                                  <div className="flex-1 min-w-0 pl-1">
                                    <p className="text-sm font-medium text-agricole-brown truncate">{cl.title}</p>
                                    <p className="text-[11px] text-agricole-gray-warm mt-1">
                                      {cl.item_count ?? 0} items
                                    </p>
                                  </div>
                                  {done ? (
                                    <span className="shrink-0 w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
                                      <svg className="w-3.5 h-3.5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                      </svg>
                                    </span>
                                  ) : (
                                    <span className="shrink-0 w-6 h-6 rounded-full bg-agricole-amber-bg flex items-center justify-center text-[11px]">⏳</span>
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
