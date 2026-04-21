'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@/components/UserProvider'
import Header from '@/components/Header'
import DepartmentGrid from '@/components/DepartmentGrid'
import SOPCard from '@/components/SOPCard'
import CreateSOPModal from '@/components/CreateSOPModal'
import { SOP, User, STATUS_CONFIG, getStatusBucket } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

type FilterKey = 'all' | 'pending' | 'complete' | 'drafts'

function MetricCell({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.1em] text-agri-ink-3 font-medium">{label}</div>
      <div
        className="font-agri-serif font-semibold leading-none tabular-nums"
        style={{ fontSize: 'clamp(22px, 3vw, 30px)', color }}
      >
        {value}
      </div>
    </div>
  )
}

function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`text-[12px] px-3 py-1.5 rounded-[3px] border transition-colors font-medium ${
        active
          ? 'bg-agri-ink-1 text-agri-paper border-agri-ink-1'
          : 'bg-white text-agri-ink-2 border-agri-line hover:border-agri-ink-3'
      }`}
    >
      {children}
    </button>
  )
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="w-2.5 h-[6px] rounded-[2px]" style={{ backgroundColor: color }} />
      <span>{label}</span>
    </span>
  )
}

export default function DashboardPage() {
  const { user, loading: userLoading } = useUser()
  const router = useRouter()
  const [sops, setSops] = useState<SOP[]>([])
  const [users, setUsers] = useState<Record<string, User>>({})
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [filter, setFilter] = useState<FilterKey>('all')
  const [sortByPending, setSortByPending] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedDept, setSelectedDept] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState<string | null>(null)

  const isAdminRole = user?.role === 'direction' || user?.role === 'ops_manager'

  useEffect(() => {
    if (userLoading) return
    if (!user) { router.push('/login'); return }
    loadData()
    if (!isAdminRole) {
      const depts = user.departments?.length ? user.departments : user.department ? [user.department] : []
      if (depts.length === 1) setSelectedDept(depts[0])
    }
  }, [user, userLoading])

  async function loadData() {
    const supabase = createClient()
    const [sopsRes, usersRes] = await Promise.all([
      supabase.from('sops').select('*, approvals(*)').order('updated_at', { ascending: false }),
      supabase.from('users').select('*'),
    ])
    setSops(sopsRes.data || [])
    const userMap: Record<string, User> = {}
    ;(usersRes.data || []).forEach(u => { userMap[u.id] = u })
    setUsers(userMap)
    setLoading(false)
  }

  async function handleSync() {
    if (!user) return
    setSyncing(true)
    setSyncMsg(null)
    try {
      const res = await fetch('/api/sync-drive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorId: user.id,
          department: user.role === 'area_manager' ? user.department : undefined,
        }),
      })
      const result = await res.json()
      setSyncMsg(
        result.imported > 0
          ? `${result.imported} manuales importados de Drive`
          : `Sincronizado — sin cambios (${result.total_found} docs)`
      )
      if (result.imported > 0) await loadData()
    } catch { /* silent */ }
    setSyncing(false)
    setTimeout(() => setSyncMsg(null), 5000)
  }

  // Visibility filter (dept access)
  const visibleSops = useMemo(() => {
    if (!user) return []
    if (isAdminRole) return sops
    const allowed = user.departments?.length
      ? user.departments
      : user.department ? [user.department] : null
    return allowed ? sops.filter(s => allowed.includes(s.department)) : sops
  }, [sops, user, isAdminRole])

  // Global totals (aggregated over visibleSops)
  const totals = useMemo(() => {
    let listos = 0, porRevisar = 0, borradores = 0
    for (const s of visibleSops) {
      const b = getStatusBucket(s.status)
      if (b === 'listo') listos++
      else if (b === 'por_revisar') porRevisar++
      else borradores++
    }
    return { total: visibleSops.length, listos, porRevisar, borradores }
  }, [visibleSops])

  // Selected dept drill-down
  const deptSops = useMemo(() => {
    if (!selectedDept) return []
    let list = visibleSops.filter(s => s.department === selectedDept)
    if (statusFilter !== 'all') list = list.filter(s => s.status === statusFilter)
    return list
  }, [visibleSops, selectedDept, statusFilter])

  if (!user) return null

  return (
    <div className="min-h-screen bg-agri-paper">
      <Header />

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8 space-y-6 font-agri-sans">

        {/* Hero: title + metrics + CTAs */}
        <section className="flex flex-col agri-lg:flex-row agri-lg:items-end gap-4 agri-lg:gap-6">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-agri-ink-3 font-semibold mb-1.5">
              Manuales de Operación
            </div>
            <h1
              className="font-agri-serif font-medium text-agri-ink-1 leading-[1.05]"
              style={{ fontSize: 'clamp(26px, 4vw, 40px)' }}
            >
              Estado por departamento
            </h1>
          </div>

          {/* Metrics card */}
          <div className="bg-white border border-agri-line rounded-[4px] px-5 py-3.5 grid grid-cols-2 sm:grid-cols-4 gap-x-6 sm:gap-x-8 gap-y-3 agri-lg:flex-1 agri-lg:max-w-[560px]">
            <MetricCell label="Total"       value={totals.total}      color="#2a2620" />
            <MetricCell label="Listos"      value={totals.listos}     color="#4a6b3a" />
            <MetricCell label="Por revisar" value={totals.porRevisar} color="#9a6d2a" />
            <MetricCell label="Borradores"  value={totals.borradores} color="#8a857d" />
          </div>

          {/* CTAs */}
          {isAdminRole && (
            <div className="flex items-center gap-2 agri-lg:shrink-0">
              <button
                onClick={handleSync}
                disabled={syncing}
                title="Sincronizar con Drive"
                className="flex-1 xs:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[3px] border border-agri-line bg-white text-[12px] font-medium text-agri-ink-2 hover:border-agri-ink-3 hover:text-agri-ink-1 transition-colors disabled:opacity-40 min-h-[40px]"
              >
                {syncing ? (
                  <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeDasharray="30 70" />
                  </svg>
                ) : (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                )}
                <span className="xs:inline">Sincronizar</span>
              </button>
              <button
                onClick={() => setShowCreate(true)}
                className="flex-1 xs:flex-initial inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-[3px] bg-agri-olive text-white text-[12px] font-semibold hover:bg-agri-olive-dk transition-colors min-h-[40px]"
              >
                + Nuevo
              </button>
            </div>
          )}
        </section>

        {/* Sync notification */}
        {syncMsg && (
          <div className="flex items-center justify-between bg-agri-paper-alt border border-agri-line rounded-[3px] px-4 py-2.5 text-[12px] text-agri-ink-2">
            <span>{syncMsg}</span>
            <button onClick={() => setSyncMsg(null)} className="text-agri-ink-3 hover:text-agri-ink-1 ml-3">✕</button>
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-[13px] text-agri-ink-3">Cargando manuales…</div>
        ) : (
          <>
            {/* Filter bar */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Mobile: native select */}
              <select
                value={filter}
                onChange={e => setFilter(e.target.value as FilterKey)}
                className="xs:hidden w-full text-[13px] px-3 py-2.5 rounded-[3px] border border-agri-line bg-white text-agri-ink-1 min-h-[44px]"
              >
                <option value="all">Todos</option>
                <option value="pending">Con pendientes</option>
                <option value="complete">Completos</option>
                <option value="drafts">Con borradores</option>
              </select>
              {/* Tablet+: pills */}
              <div className="hidden xs:flex items-center gap-2 overflow-x-auto">
                <FilterPill active={filter==='all'}      onClick={() => setFilter('all')}>Todos</FilterPill>
                <FilterPill active={filter==='pending'}  onClick={() => setFilter('pending')}>Con pendientes</FilterPill>
                <FilterPill active={filter==='complete'} onClick={() => setFilter('complete')}>Completos</FilterPill>
                <FilterPill active={filter==='drafts'}   onClick={() => setFilter('drafts')}>Con borradores</FilterPill>
              </div>
              <label className="ml-auto inline-flex items-center gap-2 text-[12px] text-agri-ink-2 select-none cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={sortByPending}
                  onChange={e => setSortByPending(e.target.checked)}
                  className="accent-agri-olive"
                />
                Más pendientes primero
              </label>
            </div>

            <DepartmentGrid
              sops={visibleSops}
              users={users}
              selectedDept={selectedDept}
              onSelectDept={setSelectedDept}
              filter={filter}
              sortByPending={sortByPending}
            />

            {/* Legend */}
            <div className="flex items-center gap-5 text-[11px] text-agri-ink-3 font-medium flex-wrap">
              <LegendDot color="#4a6b3a" label="Listos" />
              <LegendDot color="#c08a36" label="Por revisar" />
              <LegendDot color="#b4aa96" label="Borradores" />
            </div>

            {/* Dept drill-down */}
            {selectedDept && (
              <section className="space-y-3 pt-3 border-t border-agri-line">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-agri-serif text-[22px] font-medium text-agri-ink-1">{selectedDept}</h2>
                  <span className="text-[11px] text-agri-ink-2 bg-white border border-agri-line px-2 py-0.5 rounded-sm font-agri-mono tabular-nums">
                    {deptSops.length} manual{deptSops.length !== 1 ? 'es' : ''}
                  </span>
                  {isAdminRole && (
                    <button
                      onClick={() => setSelectedDept(null)}
                      className="text-[12px] text-agri-ink-3 hover:text-agri-ink-1 ml-2 font-medium"
                    >
                      ← Ver todos los departamentos
                    </button>
                  )}
                  <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="ml-auto text-[12px] border border-agri-line rounded-[3px] px-2.5 py-1.5 bg-white text-agri-ink-2 focus:outline-none focus:border-agri-ink-3"
                  >
                    <option value="all">Todos los estados</option>
                    {Object.entries(STATUS_CONFIG).map(([key, val]) => (
                      <option key={key} value={key}>{val.label}</option>
                    ))}
                  </select>
                </div>

                {deptSops.length === 0 ? (
                  <div className="py-10 text-center text-[13px] text-agri-ink-3 bg-white rounded-[4px] border border-agri-line">
                    No hay manuales{statusFilter !== 'all' ? ' con ese estado' : ''} en {selectedDept}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {deptSops.map(sop => (
                      <SOPCard key={sop.id} sop={sop} authorTitle={users[sop.author_id]?.title} />
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>

      <CreateSOPModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={loadData} />
    </div>
  )
}
