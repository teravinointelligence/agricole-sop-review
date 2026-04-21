'use client'

import { useState } from 'react'
import { DEPARTMENTS } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'
import { useUser } from './UserProvider'

interface Props {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

export default function CreateSOPModal({ open, onClose, onCreated }: Props) {
  const { user } = useUser()
  const [title, setTitle] = useState('')
  const [department, setDepartment] = useState('')
  const [driveLink, setDriveLink] = useState('')
  const [saving, setSaving] = useState(false)

  if (!open) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title || !department || !user) return

    setSaving(true)
    const supabase = createClient()
    await supabase.from('sops').insert({
      title,
      department,
      drive_link: driveLink || null,
      author_id: user.id,
      status: 'draft',
      version: '0.1',
    })

    setTitle('')
    setDepartment('')
    setDriveLink('')
    setSaving(false)
    onCreated()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-md p-4 sm:p-6 animate-fade-up pb-safe" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-agri-serif text-agri-ink-1 mb-4">Nuevo manual</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-agri-ink-1 mb-1">Título del manual *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg border border-agricole-beige focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 focus:border-agricole-olive text-sm"
              placeholder="Ej: Procedimiento de Apertura de Caja"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-agricole-brown mb-1">Departamento *</label>
            <select
              value={department}
              onChange={e => setDepartment(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg border border-agricole-beige focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 focus:border-agricole-olive text-sm"
            >
              <option value="">Seleccionar departamento</option>
              {DEPARTMENTS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-agricole-brown mb-1">Link de Google Drive</label>
            <input
              type="url"
              value={driveLink}
              onChange={e => setDriveLink(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-agricole-beige focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 focus:border-agricole-olive text-sm"
              placeholder="https://drive.google.com/..."
            />
            <p className="text-xs text-agricole-gray-warm mt-1">Opcional al crear, requerido antes de enviar a revisión</p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 rounded-lg border border-agricole-beige text-sm text-agricole-gray-warm hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !title || !department}
              className="flex-1 px-4 py-2 rounded-lg bg-agricole-olive text-white text-sm font-medium hover:bg-agricole-olive-dark transition-colors disabled:opacity-50"
            >
              {saving ? 'Creando...' : 'Crear manual'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
