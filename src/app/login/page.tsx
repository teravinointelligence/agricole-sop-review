'use client'

import { useUser } from '@/components/UserProvider'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { User, ROLE_CONFIG, DEPARTMENTS } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

const DEPT_ICONS: Record<string, string> = {
  'Administración': '🏢',
  'Almacén': '📦',
  'Atención al Cliente': '🤝',
  'Calidad': '🔬',
  'Cocina del Campo': '👨‍🍳',
  'Compras': '🛒',
  'Finanzas y Contabilidad': '💰',
  'Legal': '⚖️',
  'Logística y Almacén': '🚛',
  'Mantenimiento': '🔧',
  'Marketing': '📢',
  'Operaciones': '⚙️',
  'Producción': '🏭',
  'Recursos Humanos': '👥',
  'Seguridad e Higiene': '🛡️',
  'Tecnología - TI': '💻',
  'Tienda': '🏪',
  'Ventas y Comercial': '📊',
  'Bar y Cafetería': '☕',
}

export default function LoginPage() {
  const { user, setUser } = useUser()
  const router = useRouter()
  const [mode, setMode] = useState<'select' | 'credentials'>('credentials')
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  useEffect(() => {
    if (user) { router.push('/dashboard'); return }
    loadUsers()
  }, [user])

  async function loadUsers() {
    const supabase = createClient()
    const { data } = await supabase.from('users').select('*').order('role')
    setUsers(data || [])
    setLoading(false)
  }

  async function handleCredentialLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setAuthLoading(true)

    const supabase = createClient()
    const input = email.toLowerCase().trim()

    // Resolve username to email if needed
    let loginEmail = input
    if (!input.includes('@')) {
      const { data: userData } = await supabase
        .from('users')
        .select('email')
        .eq('username', input)
        .single()
      if (userData?.email) {
        loginEmail = userData.email
      } else {
        setError('Usuario no encontrado')
        setAuthLoading(false)
        return
      }
    }

    // Authenticate via Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    })

    if (authError) {
      if (authError.message.includes('Invalid login credentials')) {
        setError('Contraseña incorrecta')
      } else {
        setError(authError.message)
      }
      setAuthLoading(false)
      return
    }

    // Fetch user profile and set in context
    if (authData.user) {
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single()

      if (!profile) {
        // Try by email
        const { data: profileByEmail } = await supabase
          .from('users')
          .select('*')
          .eq('email', loginEmail)
          .single()
        if (profileByEmail) {
          setUser(profileByEmail)
        }
      } else {
        setUser(profile)
      }
    }

    router.push('/dashboard')
  }

  // Employee enters read-only mode for a department
  function handleDeptSelect(dept: string) {
    // Find the area_manager for this department to use as a base profile
    const mgr = users.find(u => u.role === 'area_manager' && u.department === dept)
    if (mgr) {
      // Create a read-only "employee" version — same dept but flagged
      const employeeUser: User = {
        ...mgr,
        id: mgr.id,
        title: `Empleado — ${dept}`,
        role: 'area_manager' as any,
        // We keep the same user but mark as read-only in localStorage
      }
      localStorage.setItem('agricole_readonly', 'true')
      setUser(employeeUser)
      router.push('/dashboard')
    } else {
      // No manager for this dept — just show SOPs
      const fallback: User = {
        id: 'readonly',
        title: `Consulta — ${dept}`,
        email: null,
        role: 'area_manager',
        department: dept,
        avatar: DEPT_ICONS[dept] || '📁',
        created_at: new Date().toISOString(),
      }
      localStorage.setItem('agricole_readonly', 'true')
      setUser(fallback)
      router.push('/dashboard')
    }
  }

  // Get unique departments that have SOPs (from area_manager users)
  const departments = Array.from(new Set(users.filter(u => u.department).map(u => u.department!)))

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-agricole-cream px-4 py-8">
      <div className="mb-8 text-center">
        <div className="text-5xl mb-2">🌾</div>
        <h1 className="text-3xl font-serif text-agricole-brown">Agricole</h1>
        <p className="text-agricole-gray-warm text-sm">Tienda de Campo — Manuales SOP</p>
      </div>

      {/* Toggle modes */}
      <div className="flex flex-col sm:flex-row gap-2 mb-6 w-full max-w-md sm:max-w-none sm:w-auto px-4 sm:px-0">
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
          📋 Consultar SOPs por Área
        </button>
      </div>

      {mode === 'credentials' ? (
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-5 sm:p-8 animate-fade-up">
          <h2 className="text-xl font-serif text-agricole-brown mb-1">Iniciar Sesión</h2>
          <p className="text-sm text-agricole-gray-warm mb-6">
            Jefes de área, Operaciones y Dirección
          </p>

          <form onSubmit={handleCredentialLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-agricole-brown mb-1.5">Usuario</label>
              <input
                type="text"
                value={email}
                onChange={e => { setEmail(e.target.value); setError('') }}
                placeholder="ej. luis o almacen@agricole.mx"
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
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2.5 text-sm text-red-700">{error}</div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full px-4 py-2.5 rounded-lg bg-agricole-olive text-white font-medium text-sm hover:bg-agricole-olive-dark transition-colors disabled:opacity-50"
            >
              {authLoading ? 'Verificando...' : 'Ingresar'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-agricole-beige">
            <p className="text-xs text-agricole-gray-warm text-center">
              Usa tu email @agricole.mx o nombre de usuario
            </p>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-4xl bg-white rounded-2xl shadow-lg p-4 sm:p-8 animate-fade-up">
          <h2 className="text-xl font-serif text-agricole-brown mb-1">Consulta de SOPs por Área</h2>
          <p className="text-sm text-agricole-gray-warm mb-6">
            Selecciona un departamento para consultar sus manuales. Acceso de solo lectura.
          </p>

          {loading ? (
            <div className="text-center py-8 text-agricole-gray-warm">Cargando áreas...</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
              {departments.sort().map(dept => {
                const icon = DEPT_ICONS[dept] || '📁'
                // Count SOPs for this dept
                return (
                  <button
                    key={dept}
                    onClick={() => handleDeptSelect(dept)}
                    className="flex flex-col items-center gap-2 p-4 rounded-xl border border-agricole-beige hover:border-agricole-olive hover:shadow-md transition-all group text-center"
                  >
                    <span className="text-3xl group-hover:scale-110 transition-transform">{icon}</span>
                    <span className="font-medium text-agricole-brown text-sm leading-tight">{dept}</span>
                    <span className="text-[10px] text-agricole-gray-warm bg-agricole-beige/50 px-2 py-0.5 rounded-full">
                      Solo lectura
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-agricole-beige text-center">
            <p className="text-xs text-agricole-gray-warm">
              Para solicitar modificaciones a un SOP, inicia sesión con credenciales →{' '}
              <button onClick={() => setMode('credentials')} className="text-agricole-olive font-medium underline">
                Iniciar con Credenciales
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
