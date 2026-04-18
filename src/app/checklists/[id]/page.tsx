'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useUser } from '@/components/UserProvider'
import Header from '@/components/Header'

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

interface ChecklistItem {
  id: string
  description: string
  item_type: 'check' | 'text' | 'number'
  item_order: number
  section: string | null
  placeholder: string | null
  required: boolean
}

interface Checklist {
  id: string
  title: string
  area: string
  department: string
  drive_file_url?: string | null
  items: ChecklistItem[]
  today_completion: {
    id: string
    date: string
    notes: string | null
    checklist_item_completions: {
      item_id: string
      checked: boolean
      observation: string | null
      not_applicable: boolean
      value: string | null
    }[]
  } | null
}

interface ItemState {
  checked: boolean
  observation: string
  not_applicable: boolean
  value: string
}

interface HistoryEntry {
  id: string
  date: string
  completed_at: string | null
  notes: string | null
  total_items: number
  checked_items: number
  percentage: number
}

export default function ChecklistDetailPage() {
  const { user, loading: userLoading } = useUser()
  const router = useRouter()
  const params = useParams()
  const id = params.id as string

  const [checklist, setChecklist] = useState<Checklist | null>(null)
  const [items, setItems] = useState<ChecklistItem[]>([])
  const [itemStates, setItemStates] = useState<Record<string, ItemState>>({})
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => {
    if (userLoading) return
    if (!user) { router.push('/login'); return }
  }, [user, userLoading, router])

  const fetchChecklist = useCallback(async () => {
    setLoading(true)
    setSaved(false)
    try {
      const res = await fetch(`/api/checklists/${id}?date=${date}`)
      const data = await res.json()
      if (data.error) return

      setChecklist(data)
      setItems(data.items ?? [])
      setNotes(data.today_completion?.notes ?? '')

      const states: Record<string, ItemState> = {}
      const existingCompletions = data.today_completion?.checklist_item_completions ?? []
      const completionMap = new Map(existingCompletions.map((ic: { item_id: string }) => [ic.item_id, ic]))

      for (const item of data.items ?? []) {
        const existing = completionMap.get(item.id) as { checked?: boolean; observation?: string; not_applicable?: boolean; value?: string } | undefined
        states[item.id] = {
          checked: existing?.checked ?? false,
          observation: existing?.observation ?? '',
          not_applicable: existing?.not_applicable ?? false,
          value: existing?.value ?? '',
        }
      }
      setItemStates(states)
    } catch (err) {
      console.error('Error:', err)
    } finally {
      setLoading(false)
    }
  }, [id, date])

  useEffect(() => {
    if (id && user) fetchChecklist()
  }, [fetchChecklist, id, user])

  async function fetchHistory() {
    setHistoryLoading(true)
    try {
      const res = await fetch(`/api/checklists/${id}/history`)
      const data = await res.json()
      setHistory(data.history ?? [])
    } catch (err) {
      console.error('History error:', err)
    } finally {
      setHistoryLoading(false)
    }
  }

  function toggleShowHistory() {
    setShowHistory(!showHistory)
    if (!showHistory && history.length === 0) fetchHistory()
  }

  function updateItem(itemId: string, field: keyof ItemState, value: boolean | string) {
    setItemStates((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        [field]: value,
        ...(field === 'not_applicable' && value === true ? { checked: true } : {}),
      },
    }))
    setSaved(false)
  }

  async function handleSave() {
    if (!user || !checklist) return
    setSaving(true)
    try {
      const itemsPayload = Object.entries(itemStates).map(([item_id, state]) => ({
        item_id,
        checked: state.checked,
        observation: state.observation || undefined,
        not_applicable: state.not_applicable,
        value: state.value || undefined,
      }))

      const res = await fetch(`/api/checklists/${id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.id,
          date,
          notes: notes || undefined,
          items: itemsPayload,
        }),
      })
      const data = await res.json()
      if (data.error) alert(`Error: ${data.error}`)
      else setSaved(true)
    } catch {
      alert('Error al guardar')
    } finally {
      setSaving(false)
    }
  }

  const sections = useMemo(() => {
    const groups: { section: string; items: ChecklistItem[] }[] = []
    let currentSection = ''
    for (const item of items) {
      const sec = item.section ?? 'General'
      if (sec !== currentSection) {
        currentSection = sec
        groups.push({ section: sec, items: [] })
      }
      groups[groups.length - 1].items.push(item)
    }
    return groups
  }, [items])

  const progress = useMemo(() => {
    const total = items.length
    if (total === 0) return { total: 0, done: 0, pct: 0 }
    const done = Object.entries(itemStates).filter(([itemId, s]) => {
      const item = items.find((i) => i.id === itemId)
      if (!item) return false
      if (s.not_applicable) return true
      if (item.item_type === 'check') return s.checked
      if (item.item_type === 'text' || item.item_type === 'number') return s.value.trim() !== ''
      return s.checked
    }).length
    return { total, done, pct: Math.round((done / total) * 100) }
  }, [items, itemStates])

  if (!user) return null

  if (loading) {
    return (
      <div className="min-h-screen bg-agricole-cream">
        <Header />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl border border-agricole-beige p-6 animate-pulse">
              <div className="h-5 bg-agricole-beige rounded w-2/3 mb-3" />
              <div className="h-3 bg-agricole-beige rounded w-1/3" />
            </div>
          ))}
        </main>
      </div>
    )
  }

  if (!checklist) {
    return (
      <div className="min-h-screen bg-agricole-cream">
        <Header />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
          <div className="text-4xl mb-3">❌</div>
          <p className="text-agricole-gray-warm">Checklist no encontrado</p>
          <Link href="/checklists" className="text-agricole-olive hover:underline text-sm mt-2 inline-block">
            ← Volver a Checklists
          </Link>
        </main>
      </div>
    )
  }

  const deptColor = getDeptColor(checklist.department)
  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="min-h-screen bg-agricole-cream">
      <Header />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Breadcrumb */}
        <Link href="/checklists" className="text-sm text-agricole-gray-warm hover:text-agricole-brown transition-colors inline-flex items-center gap-1">
          ← Checklists
        </Link>

        {/* Header card */}
        <div className="bg-white rounded-xl border border-agricole-beige overflow-hidden">
          <div
            className="px-5 py-4"
            style={{ background: `linear-gradient(135deg, ${deptColor}18, ${deptColor}08)` }}
          >
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <h1 className="text-lg sm:text-xl font-serif text-agricole-brown">{checklist.title}</h1>
                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{ backgroundColor: `${deptColor}20`, color: deptColor }}
                  >
                    {checklist.area}
                  </span>
                  <span className="text-xs text-agricole-gray-warm">{checklist.department}</span>
                </div>
                {checklist.drive_file_url && (
                  <a
                    href={checklist.drive_file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-agricole-olive text-xs hover:underline mt-2 inline-flex items-center gap-1"
                  >
                    ☁️ Ver en Drive →
                  </a>
                )}
              </div>

              {/* Date picker */}
              <div className="flex items-center gap-2 shrink-0">
                <label className="text-xs text-agricole-gray-warm">Fecha:</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="text-sm border border-agricole-beige rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 bg-white"
                />
                {date !== today && (
                  <button
                    onClick={() => setDate(today)}
                    className="text-xs text-agricole-olive hover:underline"
                  >
                    Hoy
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="px-5 py-3 border-t border-agricole-beige/50">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-agricole-gray-warm">Progreso: {progress.done}/{progress.total}</span>
              <span className={`text-xs font-semibold ${progress.pct === 100 ? 'text-green-600' : 'text-agricole-gray-warm'}`}>
                {progress.pct}%
              </span>
            </div>
            <div className="w-full bg-agricole-beige rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${progress.pct === 100 ? 'bg-green-500' : 'bg-agricole-olive'}`}
                style={{ width: `${progress.pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Items by section */}
        {sections.map((section) => (
          <div key={section.section} className="bg-white rounded-xl border border-agricole-beige overflow-hidden">
            <div
              className="px-5 py-2.5 border-b border-agricole-beige/50"
              style={{ background: `${deptColor}10` }}
            >
              <h2 className="text-xs font-semibold text-agricole-brown uppercase tracking-wide">{section.section}</h2>
            </div>

            <div className="divide-y divide-agricole-beige/40">
              {section.items.map((item) => {
                const state = itemStates[item.id] ?? { checked: false, observation: '', not_applicable: false, value: '' }
                const isDone = state.not_applicable || state.checked || (item.item_type !== 'check' && state.value.trim() !== '')

                return (
                  <div
                    key={item.id}
                    className={`px-5 py-3.5 transition-colors ${isDone ? 'bg-green-50/60' : ''}`}
                  >
                    {/* CHECK item */}
                    {item.item_type === 'check' && (
                      <div className="flex items-start gap-3">
                        <div className="flex items-center gap-1.5 mt-0.5 shrink-0">
                          <button
                            onClick={() => updateItem(item.id, 'checked', !state.checked)}
                            disabled={state.not_applicable}
                            className={`min-h-[36px] text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                              state.checked && !state.not_applicable
                                ? 'bg-green-500 border-green-400 text-white'
                                : 'border-agricole-beige text-agricole-gray-warm hover:border-green-400 hover:text-green-600'
                            } ${state.not_applicable ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            Sí
                          </button>
                          <button
                            onClick={() => { if (!state.not_applicable) updateItem(item.id, 'checked', false) }}
                            disabled={state.not_applicable}
                            className={`min-h-[36px] text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors border-agricole-beige text-agricole-gray-warm ${
                              state.not_applicable ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer hover:border-red-400 hover:text-red-500'
                            }`}
                          >
                            No
                          </button>
                          <button
                            onClick={() => updateItem(item.id, 'not_applicable', !state.not_applicable)}
                            className={`min-h-[36px] text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
                              state.not_applicable
                                ? 'bg-agricole-beige border-agricole-beige text-agricole-brown'
                                : 'border-agricole-beige text-agricole-gray-warm hover:border-agricole-brown/40'
                            }`}
                          >
                            N/A
                          </button>
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className={`text-sm ${isDone ? 'text-agricole-gray-warm' : 'text-agricole-brown'}`}>
                            <span
                              className="font-mono text-[10px] mr-1.5 font-semibold"
                              style={{ color: deptColor }}
                            >
                              {item.item_order}.
                            </span>
                            {item.description}
                          </p>
                          <input
                            type="text"
                            placeholder="Observaciones..."
                            value={state.observation}
                            onChange={(e) => updateItem(item.id, 'observation', e.target.value)}
                            className="mt-2 w-full text-xs border border-agricole-beige rounded-lg px-2.5 py-1.5 text-agricole-brown placeholder-agricole-gray-warm/50 focus:outline-none focus:ring-2 focus:ring-agricole-olive/20 bg-agricole-cream/50"
                          />
                        </div>
                      </div>
                    )}

                    {/* TEXT item */}
                    {item.item_type === 'text' && (
                      <div className="space-y-2">
                        <label className="text-sm text-agricole-brown flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-semibold" style={{ color: deptColor }}>
                            {item.item_order}.
                          </span>
                          {item.description}
                        </label>
                        <input
                          type="text"
                          placeholder={item.placeholder ?? 'Escribe aquí...'}
                          value={state.value}
                          onChange={(e) => updateItem(item.id, 'value', e.target.value)}
                          className="w-full text-sm border border-agricole-beige rounded-lg px-3 py-2 text-agricole-brown placeholder-agricole-gray-warm/50 focus:outline-none focus:ring-2 focus:ring-agricole-olive/20"
                        />
                      </div>
                    )}

                    {/* NUMBER item */}
                    {item.item_type === 'number' && (
                      <div className="space-y-2">
                        <label className="text-sm text-agricole-brown flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-semibold" style={{ color: deptColor }}>
                            {item.item_order}.
                          </span>
                          {item.description}
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-agricole-gray-warm text-sm">$</span>
                          <input
                            type="number"
                            step="0.01"
                            placeholder={item.placeholder ?? '0.00'}
                            value={state.value}
                            onChange={(e) => updateItem(item.id, 'value', e.target.value)}
                            className="w-full text-sm border border-agricole-beige rounded-lg pl-7 pr-3 py-2 text-agricole-brown placeholder-agricole-gray-warm/50 focus:outline-none focus:ring-2 focus:ring-agricole-olive/20"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}

        {/* Notes & Save */}
        <div className="bg-white rounded-xl border border-agricole-beige p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-agricole-gray-warm mb-1.5">
              Notas generales del día
            </label>
            <textarea
              value={notes}
              onChange={(e) => { setNotes(e.target.value); setSaved(false) }}
              placeholder="Observaciones, incidencias, notas del día..."
              rows={3}
              className="w-full text-sm border border-agricole-beige rounded-lg px-3 py-2 text-agricole-brown placeholder-agricole-gray-warm/50 focus:outline-none focus:ring-2 focus:ring-agricole-olive/20 resize-none"
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              {saved && (
                <span className="text-green-600 text-sm">✅ Guardado exitosamente</span>
              )}
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="min-h-[44px] px-6 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50"
              style={{ backgroundColor: saving ? '#6b7280' : deptColor }}
            >
              {saving ? 'Guardando...' : '💾 Guardar Checklist'}
            </button>
          </div>
        </div>

        {/* History */}
        <div className="bg-white rounded-xl border border-agricole-beige overflow-hidden">
          <button
            onClick={toggleShowHistory}
            className="w-full px-5 py-3.5 flex items-center justify-between text-agricole-gray-warm hover:bg-agricole-beige/20 transition-colors"
          >
            <span className="text-sm font-medium text-agricole-brown">📜 Historial de completados</span>
            <span className="text-xs">{showHistory ? '▲' : '▼'}</span>
          </button>
          {showHistory && (
            <div className="border-t border-agricole-beige/50">
              {historyLoading ? (
                <div className="p-6 text-center text-agricole-gray-warm text-sm">Cargando...</div>
              ) : history.length === 0 ? (
                <div className="p-6 text-center text-agricole-gray-warm text-sm">No hay historial disponible</div>
              ) : (
                <div className="divide-y divide-agricole-beige/40">
                  {history.map((entry) => (
                    <button
                      key={entry.id}
                      onClick={() => setDate(entry.date)}
                      className="w-full px-5 py-3 flex items-center justify-between hover:bg-agricole-beige/20 transition-colors text-left"
                    >
                      <span className="text-sm text-agricole-brown">
                        {new Date(entry.date + 'T12:00:00').toLocaleDateString('es-MX', {
                          weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
                        })}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-semibold ${entry.percentage === 100 ? 'text-green-600' : 'text-amber-600'}`}>
                          {entry.percentage}%
                        </span>
                        <span className="text-xs text-agricole-gray-warm">({entry.checked_items}/{entry.total_items})</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
