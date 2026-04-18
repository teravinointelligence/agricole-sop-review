'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { useUser } from '@/components/UserProvider'
import Header from '@/components/Header'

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
      const existingCompletions = data.today_completion?.checklist_item_completions ?? []
      const completionMap = new Map(existingCompletions.map((ic: { item_id: string }) => [ic.item_id, ic]))
      const states: Record<string, ItemState> = {}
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
      console.error(err)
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
      console.error(err)
    } finally {
      setHistoryLoading(false)
    }
  }

  function toggleHistory() {
    setShowHistory(v => !v)
    if (!showHistory && history.length === 0) fetchHistory()
  }

  function updateItem(itemId: string, field: keyof ItemState, value: boolean | string) {
    setItemStates(prev => ({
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
      const res = await fetch(`/api/checklists/${id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.id,
          date,
          notes: notes || undefined,
          items: Object.entries(itemStates).map(([item_id, s]) => ({
            item_id,
            checked: s.checked,
            observation: s.observation || undefined,
            not_applicable: s.not_applicable,
            value: s.value || undefined,
          })),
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
    let current = ''
    for (const item of items) {
      const sec = item.section ?? 'General'
      if (sec !== current) { current = sec; groups.push({ section: sec, items: [] }) }
      groups[groups.length - 1].items.push(item)
    }
    return groups
  }, [items])

  const progress = useMemo(() => {
    const total = items.length
    if (total === 0) return { total: 0, done: 0, pct: 0 }
    const done = Object.entries(itemStates).filter(([itemId, s]) => {
      const item = items.find(i => i.id === itemId)
      if (!item) return false
      if (s.not_applicable) return true
      if (item.item_type === 'check') return s.checked
      return s.value.trim() !== ''
    }).length
    return { total, done, pct: Math.round((done / total) * 100) }
  }, [items, itemStates])

  if (!user) return null

  const today = new Date().toISOString().split('T')[0]

  if (loading) {
    return (
      <div className="min-h-screen bg-ds-page">
        <Header />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-ds-card rounded-ds-lg border border-ds-line p-5 animate-pulse">
              <div className="h-4 bg-ds-secondary rounded w-2/3 mb-2.5" />
              <div className="h-3 bg-ds-secondary rounded w-1/4" />
            </div>
          ))}
        </main>
      </div>
    )
  }

  if (!checklist) {
    return (
      <div className="min-h-screen bg-ds-page">
        <Header />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center font-ds-sans">
          <p className="text-ds-13 text-ds-text-3 mb-2">Checklist no encontrado</p>
          <Link href="/checklists" className="text-ds-13 text-ds-success hover:underline">← Volver</Link>
        </main>
      </div>
    )
  }

  const color = getDeptColor(checklist.department)

  return (
    <div className="min-h-screen bg-ds-page">
      <Header />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-4 font-ds-sans">

        {/* Breadcrumb */}
        <Link href="/checklists" className="inline-block text-ds-12 text-ds-text-3 hover:text-ds-text-1 transition-colors">
          ← Checklists
        </Link>

        {/* Header card */}
        <div className="bg-ds-card rounded-ds-lg border border-ds-line overflow-hidden">
          <div className="px-5 py-4 border-b border-ds-line flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h1 className="text-ds-17 font-medium text-ds-text-1">{checklist.title}</h1>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <span
                  className="text-ds-11 font-medium px-2 py-0.5 rounded-ds-pill"
                  style={{ backgroundColor: `${color}18`, color }}
                >
                  {checklist.area}
                </span>
                <span className="text-ds-11 text-ds-text-3 font-normal">{checklist.department}</span>
              </div>
              {checklist.drive_file_url && (
                <a href={checklist.drive_file_url} target="_blank" rel="noopener noreferrer"
                  className="inline-block text-ds-12 text-ds-success hover:underline mt-1.5 font-normal">
                  Ver en Drive →
                </a>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label className="text-ds-12 text-ds-text-3 font-normal">Fecha</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="text-ds-12 border border-ds-line rounded-ds-md px-2.5 py-1.5 bg-ds-card text-ds-text-1 focus:outline-none focus:border-ds-line-hover"
              />
              {date !== today && (
                <button onClick={() => setDate(today)} className="text-ds-12 text-ds-success hover:underline font-normal">
                  Hoy
                </button>
              )}
            </div>
          </div>

          {/* Progress bar */}
          <div className="px-5 py-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-ds-11 text-ds-text-3 font-normal">Progreso {progress.done}/{progress.total}</span>
              <span className={`text-ds-11 font-medium ${progress.pct === 100 ? 'text-ds-success' : 'text-ds-text-3'}`}>
                {progress.pct}%
              </span>
            </div>
            <div className="w-full bg-ds-secondary rounded-ds-pill h-1.5">
              <div
                className={`h-1.5 rounded-ds-pill transition-all duration-300 ${progress.pct === 100 ? 'bg-ds-success' : 'bg-ds-brand'}`}
                style={{ width: `${progress.pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Items by section */}
        {sections.map(section => (
          <div key={section.section} className="bg-ds-card rounded-ds-lg border border-ds-line overflow-hidden">
            <div className="px-5 py-2.5 border-b border-ds-line bg-ds-secondary">
              <span className="text-ds-11 font-medium text-ds-text-2 uppercase tracking-wide">{section.section}</span>
            </div>

            <div className="divide-y divide-ds-line/50">
              {section.items.map(item => {
                const state = itemStates[item.id] ?? { checked: false, observation: '', not_applicable: false, value: '' }
                const isDone = state.not_applicable || state.checked || (item.item_type !== 'check' && state.value.trim() !== '')

                return (
                  <div key={item.id} className={`px-5 py-3.5 transition-colors ${isDone ? 'bg-ds-success-bg/40' : ''}`}>

                    {/* CHECK */}
                    {item.item_type === 'check' && (
                      <div className="flex items-start gap-3">
                        <div className="flex items-center gap-1 mt-0.5 shrink-0">
                          <button
                            onClick={() => updateItem(item.id, 'checked', !state.checked)}
                            disabled={state.not_applicable}
                            className={`min-h-[36px] text-ds-12 font-medium px-3 py-1 rounded-ds-md border transition-colors ${
                              state.checked && !state.not_applicable
                                ? 'bg-ds-success border-ds-success text-white'
                                : 'border-ds-line text-ds-text-2 hover:border-ds-success hover:text-ds-success'
                            } ${state.not_applicable ? 'opacity-30 cursor-not-allowed' : ''}`}
                          >
                            Sí
                          </button>
                          <button
                            onClick={() => { if (!state.not_applicable) updateItem(item.id, 'checked', false) }}
                            disabled={state.not_applicable}
                            className={`min-h-[36px] text-ds-12 font-medium px-3 py-1 rounded-ds-md border border-ds-line text-ds-text-2 transition-colors ${
                              state.not_applicable ? 'opacity-30 cursor-not-allowed' : 'hover:border-ds-danger-mid hover:text-ds-danger'
                            }`}
                          >
                            No
                          </button>
                          <button
                            onClick={() => updateItem(item.id, 'not_applicable', !state.not_applicable)}
                            className={`min-h-[36px] text-ds-12 px-2.5 py-1 rounded-ds-md border transition-colors ${
                              state.not_applicable
                                ? 'bg-ds-secondary border-ds-line text-ds-text-1 font-medium'
                                : 'border-ds-line text-ds-text-3 font-normal hover:border-ds-line-hover'
                            }`}
                          >
                            N/A
                          </button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-ds-13 ${isDone ? 'text-ds-text-3' : 'text-ds-text-1'} font-normal`}>
                            <span className="font-ds-mono text-ds-10 mr-1.5 font-medium" style={{ color }}>
                              {item.item_order}.
                            </span>
                            {item.description}
                          </p>
                          <input
                            type="text"
                            placeholder="Observaciones..."
                            value={state.observation}
                            onChange={e => updateItem(item.id, 'observation', e.target.value)}
                            className="mt-2 w-full text-ds-12 border border-ds-line rounded-ds-md px-2.5 py-1.5 text-ds-text-1 placeholder-ds-text-3/50 bg-ds-secondary focus:outline-none focus:border-ds-line-hover font-normal"
                          />
                        </div>
                      </div>
                    )}

                    {/* TEXT */}
                    {item.item_type === 'text' && (
                      <div className="space-y-2">
                        <label className="text-ds-13 text-ds-text-1 font-normal flex items-center gap-1.5">
                          <span className="font-ds-mono text-ds-10 font-medium" style={{ color }}>{item.item_order}.</span>
                          {item.description}
                        </label>
                        <input
                          type="text"
                          placeholder={item.placeholder ?? 'Escribe aquí...'}
                          value={state.value}
                          onChange={e => updateItem(item.id, 'value', e.target.value)}
                          className="w-full text-ds-13 border border-ds-line rounded-ds-md px-3 py-2 text-ds-text-1 placeholder-ds-text-3/50 focus:outline-none focus:border-ds-line-hover font-normal"
                        />
                      </div>
                    )}

                    {/* NUMBER */}
                    {item.item_type === 'number' && (
                      <div className="space-y-2">
                        <label className="text-ds-13 text-ds-text-1 font-normal flex items-center gap-1.5">
                          <span className="font-ds-mono text-ds-10 font-medium" style={{ color }}>{item.item_order}.</span>
                          {item.description}
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ds-text-3 text-ds-13">$</span>
                          <input
                            type="number"
                            step="0.01"
                            placeholder={item.placeholder ?? '0.00'}
                            value={state.value}
                            onChange={e => updateItem(item.id, 'value', e.target.value)}
                            className="w-full text-ds-13 border border-ds-line rounded-ds-md pl-7 pr-3 py-2 text-ds-text-1 placeholder-ds-text-3/50 focus:outline-none focus:border-ds-line-hover font-normal"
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
        <div className="bg-ds-card rounded-ds-lg border border-ds-line p-5 space-y-3">
          <label className="block text-ds-12 font-medium text-ds-text-2">Notas del día</label>
          <textarea
            value={notes}
            onChange={e => { setNotes(e.target.value); setSaved(false) }}
            placeholder="Observaciones, incidencias..."
            rows={3}
            className="w-full text-ds-13 border border-ds-line rounded-ds-md px-3 py-2 text-ds-text-1 placeholder-ds-text-3/50 focus:outline-none focus:border-ds-line-hover resize-none font-normal"
          />
          <div className="flex items-center justify-between">
            <div>
              {saved && <span className="text-ds-12 font-medium text-ds-success">Guardado</span>}
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="min-h-[40px] px-5 py-2 rounded-ds-md text-ds-13 font-medium text-white transition-opacity disabled:opacity-40"
              style={{ backgroundColor: saving ? '#B4B2A9' : color }}
            >
              {saving ? 'Guardando...' : 'Guardar checklist'}
            </button>
          </div>
        </div>

        {/* History */}
        <div className="bg-ds-card rounded-ds-lg border border-ds-line overflow-hidden">
          <button
            onClick={toggleHistory}
            className="w-full px-5 py-3.5 flex items-center justify-between text-ds-text-2 hover:bg-ds-secondary transition-colors"
          >
            <span className="text-ds-13 font-medium text-ds-text-1">Historial</span>
            <span className="text-ds-11 text-ds-text-3">{showHistory ? '▲' : '▼'}</span>
          </button>

          {showHistory && (
            <div className="border-t border-ds-line">
              {historyLoading ? (
                <p className="p-5 text-center text-ds-12 text-ds-text-3">Cargando...</p>
              ) : history.length === 0 ? (
                <p className="p-5 text-center text-ds-12 text-ds-text-3">Sin historial</p>
              ) : (
                <div className="divide-y divide-ds-line/50">
                  {history.map(entry => (
                    <button
                      key={entry.id}
                      onClick={() => setDate(entry.date)}
                      className="w-full px-5 py-3 flex items-center justify-between hover:bg-ds-secondary transition-colors text-left"
                    >
                      <span className="text-ds-13 text-ds-text-1 font-normal">
                        {new Date(entry.date + 'T12:00:00').toLocaleDateString('es-MX', {
                          weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
                        })}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`text-ds-12 font-medium ${entry.percentage === 100 ? 'text-ds-success' : 'text-ds-warning'}`}>
                          {entry.percentage}%
                        </span>
                        <span className="text-ds-11 text-ds-text-3 font-normal">
                          ({entry.checked_items}/{entry.total_items})
                        </span>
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
