'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@/components/UserProvider'
import Header from '@/components/Header'
import StatsGrid from '@/components/StatsGrid'
import SOPCard from '@/components/SOPCard'
import CreateSOPModal from '@/components/CreateSOPModal'
import { SOP, User, SOPStatus, DEPARTMENTS, STATUS_CONFIG } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

export default function DashboardPage() {
  const { user } = useUser()
  const router = useRouter()
  const [sops, setSops] = useState<SOP[]>([])
  const [users, setUsers] = useState<Record<string, User>>({})
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterDept, setFilterDept] = useState<string>('all')
  const [syncing, setSyncing] = useState(false)
  const [syncResult, setSyncResult] = useState<{ imported: number; total_found: number } | null>(null)

  useEffect(() => {
    if (!user) {
      router.push('/login')
      return
    }
    loadData()
  }, [user])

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
    setSyncResult(null)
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
      setSyncResult(result)
      if (result.imported > 0) {
        await loadData()
      }
    } catch (err) {
      console.error('Sync error:', err)
    }
    setSyncing(false)
    setTimeout(() => setSyncResult(null), 5000)
  }

  if (!user) return null

  // Filter SOPs based on role
  let visibleSops = sops
  if (user.role === 'area_manager') {
    visibleSops = sops.filter(s => s.department === user.department)
  }

  // Apply filters
  if (filterStatus !== 'all') {
    visibleSops = visibleSops.filter(s => s.status === filterStatus)
  }
  if (filterDept !== 'all') {
    visibleSops = visibleSops.filter(s => s.department === filterDept)
  }

  return (
    <div className="min-h-screen bg-agricole-cream">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-serif text-agricole-brown">Dashboard</h2>
            <p className="text-sm text-agricole-gray-warm">
              {user.role === 'area_manager' ? `SOPs de ${user.department}` : 'Todos los departamentos'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleSync}
              disabled={syncing}
              className="px-4 py-2 rounded-lg border border-agricole-drive-blue text-agricole-drive-blue text-sm font-medium hover:bg-blue-50 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {syncing ? (
                <>
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeDasharray="30 70" /></svg>
                  Sincronizando...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M7.71 3.5L1.15 15l4.58 7.5h13.54l4.58-7.5L17.29 3.5H7.71zM14.37 5.5l4.87 8H10.5l-4.87-8h8.74z"/></svg>
                  Sincronizar Drive
                </>
              )}
            </button>
            <button
              onClick={() => setShowCreate(true)}
              className="px-4 py-2 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors flex items-center gap-2"
            >
              <span>+</span> Nuevo SOP
            </button>
          </div>
        </div>

        {/* Sync result notification */}
        {syncResult && (
          <div className="bg-agricole-blue-bg border border-blue-200 rounded-lg px-4 py-3 text-sm text-agricole-blue-text animate-fade-up flex items-center justify-between">
            <span>
              {syncResult.imported > 0
                ? `Se importaron ${syncResult.imported} SOPs nuevos de Google Drive (${syncResult.total_found} documentos encontrados)`
                : `Todo sincronizado — ${syncResult.total_found} documentos en Drive, sin nuevos por importar`}
            </span>
            <button onClick={() => setSyncResult(null)} className="text-blue-400 hover:text-blue-600">✕</button>
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-agricole-gray-warm">Cargando...</div>
        ) : (
          <>
            <StatsGrid sops={visibleSops} />

            {/* Filters */}
            <div className="flex flex-wrap gap-3">
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-agricole-beige text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agricole-olive/30"
              >
                <option value="all">Todos los estados</option>
                {Object.entries(STATUS_CONFIG).map(([key, val]) => (
                  <option key={key} value={key}>{val.icon} {val.label}</option>
                ))}
              </select>

              {user.role !== 'area_manager' && (
                <select
                  value={filterDept}
                  onChange={e => setFilterDept(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-agricole-beige text-sm bg-white focus:outline-none focus:ring-2 focus:ring-agricole-olive/30"
                >
                  <option value="all">Todos los departamentos</option>
                  {DEPARTMENTS.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              )}
            </div>

            {/* SOP List */}
            <div className="space-y-3">
              {visibleSops.length === 0 ? (
                <div className="text-center py-12 text-agricole-gray-warm">
                  No hay SOPs que mostrar
                </div>
              ) : (
                visibleSops.map(sop => (
                  <SOPCard
                    key={sop.id}
                    sop={sop}
                    authorTitle={users[sop.author_id]?.title}
                  />
                ))
              )}
            </div>
          </>
        )}
      </main>

      <CreateSOPModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={loadData}
      />
    </div>
  )
}
