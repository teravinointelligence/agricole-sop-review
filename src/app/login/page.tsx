'use client'

import { useUser } from '@/components/UserProvider'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { User, ROLE_CONFIG } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const { user, setUser } = useUser()
  const router = useRouter()
  const [mode, setMode] = useState<'select' | 'credentials'>('select')
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  // Credentials mode
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  useEffect(() => {
    if (user) {
      router.push('/dashboard')
      return
    }
    loadUsers()
  }, [user])

  async function loadUsers() {
    const supabase = createClient()
    const { data } = await supabase
      .from('users')
      .select('*')
      .order('role')
    setUsers(data || [])
    setLoading(false)
  }

  async function handleCredentialLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setAuthLoading(true)

    const supabase = createClient()
    const input = email.toLowerCase().trim()

    // Try finding by username first, then by email
    let { data } = await supabase
      .from('users')
      .select('*')
      .eq('username', input)
      .single()

    if (!data) {
      const res = await supabase
        .from('users')
        .select('*')
        .eq('email', input)
        .single()
      data = res.data
    }

    if (!data) {
      setError('Usuario o correo no encontrado en el sistema')
      setAuthLoading(false)
      return
    }

    // Check password
    if (data.password !== password) {
      setError('Contraseña incorrecta')
      setAuthLoading(false)
      return
    }

    setUser(data)
    router.push('/dashboard')
  }

  function handleSelect(u: User) {
    setUser(u)
    router.push('/dashboard')
  }

  const grouped = {
    area_manager: users.filter(u => u.role === 'area_manager'),
    ops_manager: users.filter(u => u.role === 'ops_manager'),
    direction: users.filter(u => u.role === 'direction'),
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-agricole-cream px-4">
      <div className="mb-8 text-center">
        <div className="text-5xl mb-2">🌾</div>
        <h1 className="text-3xl font-serif text-agricole-brown">Agricole</h1>
        <p className="text-agricole-gray-warm text-sm">Tienda de Campo — Manuales SOP</p>
      </div>

      {/* Toggle between modes */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setMode('credentials')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            mode === 'credentials'
              ? 'bg-agricole-olive text-white'
              : 'bg-white border border-agricole-beige text-agricole-gray-warm hover:bg-gray-50'
          }`}
        >
          🔐 Iniciar con Credenciales
        </button>
        <button
          onClick={() => setMode('select')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            mode === 'select'
              ? 'bg-agricole-olive text-white'
              : 'bg-white border border-agricole-beige text-agricole-gray-warm hover:bg-gray-50'
          }`}
        >
          👤 Seleccionar Perfil
        </button>
      </div>

      {mode === 'credentials' ? (
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8 animate-fade-up">
          <h2 className="text-xl font-serif text-agricole-brown mb-1">Iniciar Sesión</h2>
          <p className="text-sm text-agricole-gray-warm mb-6">Ingresa tus credenciales para acceder al sistema</p>

          <form onSubmit={handleCredentialLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-agricole-brown mb-1.5">Usuario o correo electrónico</label>
              <input
                type="text"
                value={email}
                onChange={e => { setEmail(e.target.value); setError('') }}
                placeholder="liz"
                className="w-full px-4 py-2.5 rounded-lg border border-agricole-beige focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 focus:border-agricole-olive text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-agricole-brown mb-1.5">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError('') }}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-lg border border-agricole-beige focus:outline-none focus:ring-2 focus:ring-agricole-olive/30 focus:border-agricole-olive text-sm"
                required
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full px-4 py-2.5 rounded-lg bg-agricole-olive text-white font-medium text-sm hover:bg-agricole-olive-dark transition-colors disabled:opacity-50"
            >
              {authLoading ? 'Verificando...' : 'Ingresar'}
            </button>
          </form>

          <p className="text-xs text-agricole-gray-warm text-center mt-4">
            Contraseña por defecto: <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded">1234</span>
          </p>
        </div>
      ) : (
        <div className="w-full max-w-3xl bg-white rounded-2xl shadow-lg p-8 animate-fade-up">
          <h2 className="text-xl font-serif text-agricole-brown mb-1">Selecciona tu perfil</h2>
          <p className="text-sm text-agricole-gray-warm mb-6">Acceso rápido — Haz clic en tu puesto para ingresar</p>

          {loading ? (
            <div className="text-center py-8 text-agricole-gray-warm">Cargando perfiles...</div>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-agricole-gray-warm mb-3">
                  Dirección y Operaciones
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[...grouped.direction, ...grouped.ops_manager].map(u => (
                    <UserCard key={u.id} user={u} onClick={() => handleSelect(u)} />
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-agricole-gray-warm mb-3">
                  Gerentes de Área
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {grouped.area_manager.map(u => (
                    <UserCard key={u.id} user={u} onClick={() => handleSelect(u)} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function UserCard({ user, onClick }: { user: User; onClick: () => void }) {
  const roleConfig = ROLE_CONFIG[user.role]
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 p-3 rounded-xl border border-agricole-beige hover:border-agricole-olive hover:shadow-md transition-all text-left w-full group"
    >
      <span className="text-2xl">{user.avatar}</span>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-agricole-brown text-sm truncate">{user.title}</div>
        <div className="flex items-center gap-2 mt-0.5">
          <span
            className="text-xs px-2 py-0.5 rounded-full border"
            style={{ borderColor: roleConfig.color, color: roleConfig.color }}
          >
            Nivel {roleConfig.level}
          </span>
          {user.department && (
            <span className="text-xs text-agricole-gray-warm truncate">{user.department}</span>
          )}
        </div>
      </div>
    </button>
  )
}
