'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useUser } from '@/components/UserProvider'
import Header from '@/components/Header'
import { Badge } from '@/components/ui/Badge'
import { DEPARTMENTS, ROLE_CONFIG, UserRole } from '@/lib/constants'

// ── Types ────────────────────────────────────────────────────────────────────
interface AdminUser {
  id: string
  title: string
  email: string | null
  role: UserRole
  department: string | null
  departments: string[] | null
  avatar: string
  username: string | null
  activo: boolean | null
  created_at: string
}

const ROLE_BADGE: Record<UserRole, 'success' | 'warning' | 'info'> = {
  direction:    'info',
  ops_manager:  'warning',
  area_manager: 'success',
}

const EMPTY_FORM = {
  title: '', email: '', username: '', password: '',
  role: 'area_manager' as UserRole,
  department: '', departments: [] as string[],
  avatar: '👤',
}

// ── UserModal ─────────────────────────────────────────────────────────────────
function UserModal({
  user, onClose, onSaved, requesterId,
}: {
  user: AdminUser | null
  onClose: () => void
  onSaved: () => void
  requesterId: string
}) {
  const isEdit = !!user
  const [form, setForm] = useState(
    user
      ? {
          title: user.title,
          email: user.email ?? '',
          username: user.username ?? '',
          password: '',
          role: user.role,
          department: user.department ?? '',
          departments: user.departments ?? [],
          avatar: user.avatar,
        }
      : { ...EMPTY_FORM }
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function setField<K extends keyof typeof form>(key: K, value: typeof form[K]) {
    setForm(f => ({ ...f, [key]: value }))
  }

  function toggleDept(dept: string) {
    setForm(f => ({
      ...f,
      departments: f.departments.includes(dept)
        ? f.departments.filter(d => d !== dept)
        : [...f.departments, dept],
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const url = isEdit ? `/api/admin/users/${user!.id}` : '/api/admin/users'
      const method = isEdit ? 'PATCH' : 'POST'
      const body: Record<string, unknown> = { requesterId, ...form }
      if (isEdit && !form.password) delete body.password

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Error desconocido'); return }
      onSaved()
    } catch {
      setError('Error de red')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-ds-card rounded-ds-xl border border-ds-line w-full max-w-lg max-h-[90vh] overflow-y-auto font-ds-sans"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-ds-line flex items-center justify-between">
          <h2 className="text-ds-15 font-medium text-ds-text-1">
            {isEdit ? 'Editar usuario' : 'Nuevo usuario'}
          </h2>
          <button onClick={onClose} className="text-ds-text-3 hover:text-ds-text-1 text-ds-17">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          {/* Nombre + Avatar */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-ds-12 font-medium text-ds-text-2 mb-1">Nombre</label>
              <input
                required
                value={form.title}
                onChange={e => setField('title', e.target.value)}
                placeholder="Marco García"
                className="w-full text-ds-13 border border-ds-line rounded-ds-md px-3 py-2 text-ds-text-1 focus:outline-none focus:border-ds-line-hover"
              />
            </div>
            <div className="w-20">
              <label className="block text-ds-12 font-medium text-ds-text-2 mb-1">Avatar</label>
              <input
                value={form.avatar}
                onChange={e => setField('avatar', e.target.value)}
                placeholder="👤"
                className="w-full text-center text-ds-17 border border-ds-line rounded-ds-md px-2 py-2 focus:outline-none focus:border-ds-line-hover"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-ds-12 font-medium text-ds-text-2 mb-1">Email</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={e => setField('email', e.target.value)}
              placeholder="usuario@agricole.mx"
              className="w-full text-ds-13 border border-ds-line rounded-ds-md px-3 py-2 text-ds-text-1 focus:outline-none focus:border-ds-line-hover"
            />
          </div>

          {/* Username + Password */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-ds-12 font-medium text-ds-text-2 mb-1">Usuario (opcional)</label>
              <input
                value={form.username}
                onChange={e => setField('username', e.target.value)}
                placeholder="marco"
                className="w-full text-ds-13 border border-ds-line rounded-ds-md px-3 py-2 text-ds-text-1 focus:outline-none focus:border-ds-line-hover font-ds-mono"
              />
            </div>
            <div className="flex-1">
              <label className="block text-ds-12 font-medium text-ds-text-2 mb-1">
                Contraseña {isEdit && <span className="text-ds-text-3 font-normal">(dejar en blanco = sin cambio)</span>}
              </label>
              <input
                type="password"
                required={!isEdit}
                value={form.password}
                onChange={e => setField('password', e.target.value)}
                placeholder={isEdit ? '••••' : 'Contraseña inicial'}
                className="w-full text-ds-13 border border-ds-line rounded-ds-md px-3 py-2 text-ds-text-1 focus:outline-none focus:border-ds-line-hover"
              />
            </div>
          </div>

          {/* Rol */}
          <div>
            <label className="block text-ds-12 font-medium text-ds-text-2 mb-1">Rol</label>
            <select
              value={form.role}
              onChange={e => setField('role', e.target.value as UserRole)}
              className="w-full text-ds-13 border border-ds-line rounded-ds-md px-3 py-2 text-ds-text-1 bg-ds-card focus:outline-none focus:border-ds-line-hover"
            >
              {Object.entries(ROLE_CONFIG).map(([key, cfg]) => (
                <option key={key} value={key}>N{cfg.level} — {cfg.label}</option>
              ))}
            </select>
          </div>

          {/* Departamento principal */}
          <div>
            <label className="block text-ds-12 font-medium text-ds-text-2 mb-1">
              Departamento principal
              <span className="text-ds-text-3 font-normal ml-1">(para área managers)</span>
            </label>
            <select
              value={form.department}
              onChange={e => setField('department', e.target.value)}
              className="w-full text-ds-13 border border-ds-line rounded-ds-md px-3 py-2 text-ds-text-1 bg-ds-card focus:outline-none focus:border-ds-line-hover"
            >
              <option value="">Todos los departamentos</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          {/* Departamentos adicionales — solo para area_manager */}
          {form.role === 'area_manager' && (
            <div>
              <label className="block text-ds-12 font-medium text-ds-text-2 mb-2">
                Departamentos visibles
                <span className="text-ds-text-3 font-normal ml-1">
                  ({form.departments.length} seleccionado{form.departments.length !== 1 ? 's' : ''})
                </span>
              </label>
              <div className="border border-ds-line rounded-ds-md p-3 max-h-48 overflow-y-auto bg-ds-secondary/40 grid grid-cols-2 gap-y-1.5">
                {DEPARTMENTS.map(dept => (
                  <label key={dept} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.departments.includes(dept)}
                      onChange={() => toggleDept(dept)}
                      className="accent-ds-brand"
                    />
                    <span className="text-ds-12 text-ds-text-1 font-normal">{dept}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {error && (
            <p className="text-ds-12 text-ds-danger font-normal bg-ds-danger-bg px-3 py-2 rounded-ds-md">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-ds-13 text-ds-text-2 border border-ds-line rounded-ds-md hover:border-ds-line-hover transition-colors font-normal"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-ds-13 font-medium text-white bg-ds-brand rounded-ds-md hover:opacity-90 transition-opacity disabled:opacity-40"
            >
              {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── PasswordModal ─────────────────────────────────────────────────────────────
function PasswordModal({
  user, onClose, onSaved, requesterId,
}: {
  user: AdminUser
  onClose: () => void
  onSaved: () => void
  requesterId: string
}) {
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/admin/users/${user.id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterId, password }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Error'); return }
      setDone(true)
      setTimeout(onSaved, 1200)
    } catch {
      setError('Error de red')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-ds-card rounded-ds-xl border border-ds-line w-full max-w-sm font-ds-sans"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-ds-line flex items-center justify-between">
          <h2 className="text-ds-15 font-medium text-ds-text-1">Cambiar contraseña</h2>
          <button onClick={onClose} className="text-ds-text-3 hover:text-ds-text-1">✕</button>
        </div>
        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          <p className="text-ds-13 text-ds-text-2 font-normal">{user.title} · {user.email}</p>
          <div>
            <label className="block text-ds-12 font-medium text-ds-text-2 mb-1">Nueva contraseña</label>
            <input
              required
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Mínimo 4 caracteres"
              autoFocus
              className="w-full text-ds-13 border border-ds-line rounded-ds-md px-3 py-2 text-ds-text-1 focus:outline-none focus:border-ds-line-hover"
            />
          </div>
          {error && <p className="text-ds-12 text-ds-danger">{error}</p>}
          {done && <p className="text-ds-12 text-ds-success font-medium">✓ Contraseña actualizada</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-ds-13 text-ds-text-2 border border-ds-line rounded-ds-md hover:border-ds-line-hover font-normal">
              Cancelar
            </button>
            <button type="submit" disabled={saving || done}
              className="px-5 py-2 text-ds-13 font-medium text-white bg-ds-brand rounded-ds-md hover:opacity-90 disabled:opacity-40">
              {saving ? 'Guardando...' : 'Actualizar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AdminUsersPage() {
  const { user, loading: userLoading } = useUser()
  const router = useRouter()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [editUser, setEditUser] = useState<AdminUser | null | 'new'>('new' as never)
  const [showModal, setShowModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [passwordUser, setPasswordUser] = useState<AdminUser | null>(null)

  const isAdmin = user?.role === 'direction' || user?.role === 'ops_manager'

  useEffect(() => {
    if (userLoading) return
    if (!user || !isAdmin) { router.push('/dashboard'); return }
    loadUsers()
  }, [user, userLoading])

  async function loadUsers() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'x-requester-id': user!.id },
      })
      const data = await res.json()
      if (Array.isArray(data)) setUsers(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function openCreate() { setSelectedUser(null); setShowModal(true) }
  function openEdit(u: AdminUser) { setSelectedUser(u); setShowModal(true) }
  function openPassword(u: AdminUser) { setPasswordUser(u); setShowPassword(true) }

  async function toggleActivo(u: AdminUser) {
    await fetch(`/api/admin/users/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requesterId: user!.id, ...u, activo: !u.activo }),
    })
    loadUsers()
  }

  if (!user) return null

  const active = users.filter(u => u.activo !== false)
  const inactive = users.filter(u => u.activo === false)

  return (
    <div className="min-h-screen bg-ds-page">
      <Header />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5 font-ds-sans">

        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-ds-17 font-medium text-ds-text-1">Usuarios</h2>
            <p className="text-ds-12 text-ds-text-3 font-normal mt-0.5">
              {active.length} activo{active.length !== 1 ? 's' : ''}
              {inactive.length > 0 && ` · ${inactive.length} inactivo${inactive.length !== 1 ? 's' : ''}`}
            </p>
          </div>
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 px-4 py-2 bg-ds-brand text-white text-ds-13 font-medium rounded-ds-md hover:opacity-90 transition-opacity"
          >
            + Nuevo usuario
          </button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-ds-card rounded-ds-lg border border-ds-line p-4 animate-pulse">
                <div className="h-4 bg-ds-secondary rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-ds-card rounded-ds-lg border border-ds-line overflow-hidden">
            {/* Active users */}
            {active.map((u, i) => (
              <div
                key={u.id}
                className={`flex items-center gap-4 px-5 py-3.5 ${i < active.length - 1 || inactive.length > 0 ? 'border-b border-ds-line' : ''}`}
              >
                {/* Avatar + name */}
                <span className="text-xl shrink-0 w-8 text-center">{u.avatar}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-ds-13 font-medium text-ds-text-1 truncate">{u.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-ds-11 text-ds-text-3 font-normal">{u.email}</span>
                    {u.username && (
                      <span className="text-ds-10 text-ds-text-3 font-ds-mono">@{u.username}</span>
                    )}
                  </div>
                </div>

                {/* Role */}
                <div className="hidden sm:block shrink-0">
                  <Badge variant={ROLE_BADGE[u.role]}>
                    {ROLE_CONFIG[u.role].label}
                  </Badge>
                </div>

                {/* Departments */}
                <div className="hidden md:block shrink-0 max-w-[200px]">
                  {u.departments?.length ? (
                    <p className="text-ds-11 text-ds-text-2 font-normal truncate">
                      {u.departments.join(', ')}
                    </p>
                  ) : u.department ? (
                    <p className="text-ds-11 text-ds-text-2 font-normal truncate">{u.department}</p>
                  ) : (
                    <p className="text-ds-11 text-ds-text-3 font-normal">Todos</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openPassword(u)}
                    title="Cambiar contraseña"
                    className="p-1.5 text-ds-text-3 hover:text-ds-text-1 hover:bg-ds-secondary rounded-ds-sm transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => openEdit(u)}
                    title="Editar"
                    className="p-1.5 text-ds-text-3 hover:text-ds-text-1 hover:bg-ds-secondary rounded-ds-sm transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
                    </svg>
                  </button>
                  <button
                    onClick={() => toggleActivo(u)}
                    title="Desactivar"
                    className="p-1.5 text-ds-text-3 hover:text-ds-danger hover:bg-ds-danger-bg rounded-ds-sm transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}

            {/* Inactive users — collapsible section */}
            {inactive.length > 0 && (
              <details className="group">
                <summary className="px-5 py-3 flex items-center gap-2 cursor-pointer text-ds-12 text-ds-text-3 hover:bg-ds-secondary list-none">
                  <svg className="w-3.5 h-3.5 transition-transform group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                  {inactive.length} usuario{inactive.length !== 1 ? 's' : ''} inactivo{inactive.length !== 1 ? 's' : ''}
                </summary>
                {inactive.map((u, i) => (
                  <div
                    key={u.id}
                    className={`flex items-center gap-4 px-5 py-3.5 opacity-50 ${i < inactive.length - 1 ? 'border-b border-ds-line' : ''}`}
                  >
                    <span className="text-xl shrink-0 w-8 text-center">{u.avatar}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-ds-13 font-medium text-ds-text-1 truncate">{u.title}</p>
                      <p className="text-ds-11 text-ds-text-3">{u.email}</p>
                    </div>
                    <Badge variant="neutral">Inactivo</Badge>
                    <button
                      onClick={() => toggleActivo(u)}
                      className="text-ds-12 text-ds-success hover:underline font-normal"
                    >
                      Reactivar
                    </button>
                  </div>
                ))}
              </details>
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      {showModal && (
        <UserModal
          user={selectedUser}
          requesterId={user.id}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); loadUsers() }}
        />
      )}
      {showPassword && passwordUser && (
        <PasswordModal
          user={passwordUser}
          requesterId={user.id}
          onClose={() => setShowPassword(false)}
          onSaved={() => { setShowPassword(false) }}
        />
      )}
    </div>
  )
}
