'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@/components/UserProvider'
import Header from '@/components/Header'
import DepartmentGrid from '@/components/DepartmentGrid'
import SOPCard from '@/components/SOPCard'
import CreateSOPModal from '@/components/CreateSOPModal'
import { SOP, User, STATUS_CONFIG } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

export default function DashboardPage() {
  const { user, loading: userLoading } = useUser()
  const router = useRouter()
  const [sops, setSops] = useState<SOP[]>([])
  const [users, setUsers] = useState<Record<string, User>>({})
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [filterStatus, setFilterStatus] = useState<string>('all')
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
          ? `${result.imported} SOPs importados de Drive`
          : `Sincronizado — sin cambios (${result.total_found} docs)`
      )
      if (result.imported > 0) await loadData()
    } catch { /* silent */ }
    setSyncing(false)
    setTimeout(() => setSyncMsg(null), 5000)
  }

  if (!user) return null

  // Visibility filter
  let visibleSops = sops
  if (!isAdminRole) {
    const allowed = user.departments?.length
      ? user.departments
      : user.department ? [user.department] : null
    if (allowed) visibleSops = visibleSops.filter(s => allowed.includes(s.department))
  }
  if (filterStatus !== 'all') visibleSops = visibleSops.filter(s => s.status === filterStatus)

  const deptSops = selectedDept ? visibleSops.filter(s => s.department === selectedDept) : []

  return (
    <div className="min-h-screen bg-ds-page">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 font-ds-sans">

        {/* Page header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-ds-17 font-medium text-ds-text-1">SOPs</h2>
            <p className="text-ds-12 text-ds-text-3 font-normal mt-0.5">Organizados por departamento</p>
          </div>
          {isAdminRole && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleSync}
                disabled={syncing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-ds-md border border-ds-line text-ds-13 text-ds-text-2 font-normal hover:border-ds-line-hover hover:text-ds-text-1 transition-colors disabled:opacity-40"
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
                <span className="hidden sm:inline">Sincronizar Drive</span>
              </button>
              <button
                onClick={() => setShowCreate(true)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-ds-md bg-ds-brand text-white text-ds-13 font-medium hover:opacity-90 transition-opacity"
              >
                + <span className="hidden sm:inline">Nuevo SOP</span>
              </button>
            </div>
          )}
        </div>

        {/* Sync notification */}
        {syncMsg && (
          <div className="flex items-center justify-between bg-ds-secondary border border-ds-line rounded-ds-md px-4 py-2.5 text-ds-12 text-ds-text-2">
            <span>{syncMsg}</span>
            <button onClick={() => setSyncMsg(null)} className="text-ds-text-3 hover:text-ds-text-1 ml-3">✕</button>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-ds-13 text-ds-text-3">Cargando...</div>
        ) : (
          <>
            <DepartmentGrid
              sops={visibleSops}
              selectedDept={selectedDept}
              onSelectDept={setSelectedDept}
              userDepartment={user.department}
              isAdmin={isAdminRole}
            />

            {/* Dept SOP list */}
            {selectedDept && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-ds-13 font-medium text-ds-text-1">{selectedDept}</span>
                  <span className="text-ds-11 text-ds-text-3 bg-ds-secondary px-2 py-0.5 rounded-ds-pill">
                    {deptSops.length} SOP{deptSops.length !== 1 ? 's' : ''}
                  </span>
                  <select
                    value={filterStatus}
                    onChange={e => setFilterStatus(e.target.value)}
                    className="ml-auto text-ds-12 border border-ds-line rounded-ds-md px-2.5 py-1 bg-ds-card text-ds-text-2 focus:outline-none focus:border-ds-line-hover"
                  >
                    <option value="all">Todos los estados</option>
                    {Object.entries(STATUS_CONFIG).map(([key, val]) => (
                      <option key={key} value={key}>{val.label}</option>
                    ))}
                  </select>
                </div>

                {deptSops.length === 0 ? (
                  <div className="py-10 text-center text-ds-13 text-ds-text-3 bg-ds-card rounded-ds-lg border border-ds-line">
                    No hay SOPs{filterStatus !== 'all' ? ' con ese estado' : ''} en {selectedDept}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {deptSops.map(sop => (
                      <SOPCard key={sop.id} sop={sop} authorTitle={users[sop.author_id]?.title} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {!selectedDept && (
              <p className="text-center text-ds-12 text-ds-text-3 py-4">
                Selecciona un departamento para ver sus SOPs
              </p>
            )}
          </>
        )}
      </main>

      <CreateSOPModal open={showCreate} onClose={() => setShowCreate(false)} onCreated={loadData} />
    </div>
  )
}
