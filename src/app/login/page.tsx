'use client'

import { useUser } from '@/components/UserProvider'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { User } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

const DEPT_ICONS: Record<string, string> = {
  'Administración': '🏢', 'Almacén': '📦', 'Atención al Cliente': '🤝',
  'Calidad': '🔬', 'Cocina del Campo': '👨‍🍳', 'Compras': '🛒',
  'Finanzas y Contabilidad': '💰', 'Legal': '⚖️', 'Logística y Almacén': '🚛',
  'Mantenimiento': '🔧', 'Marketing': '📢', 'Operaciones': '⚙️',
  'Producción': '🏭', 'Recursos Humanos': '👥', 'Seguridad e Higiene': '🛡️',
  'Tecnología - TI': '💻', 'Tienda': '🏪', 'Ventas y Comercial': '📊',
  'Bar y Cafetería': '☕',
}

function LeafIcon() {
  return (
    <svg width="56" height="64" viewBox="0 0 56 64" fill="none">
      {/* Stem */}
      <path d="M28 60V32" stroke="#2D5016" strokeWidth="2.5" strokeLinecap="round"/>
      {/* Left lower leaf */}
      <path d="M28 44C28 44 16 40 10 28C10 28 22 20 28 36Z" fill="#2D5016"/>
      {/* Right middle leaf */}
      <path d="M28 36C28 36 40 32 46 20C46 20 34 12 28 28Z" fill="#3D6B2C"/>
      {/* Left upper leaf */}
      <path d="M28 30C28 30 18 24 18 12C18 12 30 14 28 28Z" fill="#2D5016"/>
      {/* Right upper leaf */}
      <path d="M28 22C28 22 36 16 38 6C38 6 28 6 26 18Z" fill="#3D6B2C"/>
    </svg>
  )
}

export default function LoginPage() {
  const { user, setUser } = useUser()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [showDepts, setShowDepts] = useState(false)
  const [users, setUsers] = useState<User[]>([])
  const [loadingDepts, setLoadingDepts] = useState(false)

  useEffect(() => {
    if (user) { router.push('/dashboard'); return }
  }, [user])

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

    if (authData.user) {
      const { data: profile } = await supabase
        .from('users').select('*').eq('id', authData.user.id).single()
      if (!profile) {
        const { data: profileByEmail } = await supabase
          .from('users').select('*').eq('email', loginEmail).single()
        if (profileByEmail) setUser(profileByEmail)
      } else {
        setUser(profile)
      }
    }

    router.push('/dashboard')
  }

  async function openDepts() {
    setShowDepts(true)
    if (users.length === 0) {
      setLoadingDepts(true)
      const supabase = createClient()
      const { data } = await supabase.from('users').select('*').order('role')
      setUsers(data || [])
      setLoadingDepts(false)
    }
  }

  function handleDeptSelect(dept: string) {
    const mgr = users.find(u => u.role === 'area_manager' && u.department === dept)
    const baseUser: User = mgr
      ? { ...mgr, title: `Empleado — ${dept}` }
      : { id: 'readonly', title: `Consulta — ${dept}`, email: null,
          role: 'area_manager', department: dept, departments: null, avatar: DEPT_ICONS[dept] || '📁',
          created_at: new Date().toISOString() }
    localStorage.setItem('agricole_readonly', 'true')
    setUser(baseUser)
    router.push('/dashboard')
  }

  const departments = Array.from(new Set(users.filter(u => u.department).map(u => u.department!)))

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F4EF] px-4 py-12">

      {/* Logo + title */}
      <div className="text-center mb-8">
        <div className="flex justify-center mb-3">
          <LeafIcon />
        </div>
        <h1 className="text-4xl font-serif font-bold text-[#2D5016]">Agricole</h1>
        <p className="text-[#8B8578] text-sm mt-1 tracking-wide">SOP Manager</p>
      </div>

      {/* Login card */}
      {!showDepts ? (
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-gray-100 px-7 py-8 animate-fade-up">
          <form onSubmit={handleCredentialLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Correo electrónico
              </label>
              <input
                type="text"
                value={email}
                onChange={e => { setEmail(e.target.value); setError('') }}
                placeholder="tu@agricole.com"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#3D6B2C]/25 focus:border-[#3D6B2C] transition-colors"
                required
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError('') }}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#3D6B2C]/25 focus:border-[#3D6B2C] transition-colors"
                required
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-xl bg-[#3D6B2C] hover:bg-[#2D5016] text-white font-semibold text-base transition-colors disabled:opacity-50 mt-1"
            >
              {authLoading ? 'Verificando...' : 'Iniciar Sesión'}
            </button>
          </form>
        </div>
      ) : (
        /* Department selector */
        <div className="w-full max-w-2xl bg-white rounded-2xl shadow-sm border border-gray-100 px-6 py-8 animate-fade-up">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-serif font-bold text-[#2D5016]">Consultar por Área</h2>
              <p className="text-sm text-[#8B8578] mt-0.5">Acceso de solo lectura</p>
            </div>
            <button
              onClick={() => setShowDepts(false)}
              className="text-sm text-[#8B8578] hover:text-[#2D5016] transition-colors"
            >
              ← Volver
            </button>
          </div>

          {loadingDepts ? (
            <div className="text-center py-8 text-[#8B8578] text-sm">Cargando áreas...</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
              {departments.sort().map(dept => (
                <button
                  key={dept}
                  onClick={() => handleDeptSelect(dept)}
                  className="flex flex-col items-center gap-2 p-3 sm:p-4 rounded-xl border border-gray-200 hover:border-[#3D6B2C] hover:shadow-md transition-all group text-center min-h-[90px]"
                >
                  <span className="text-2xl group-hover:scale-110 transition-transform">
                    {DEPT_ICONS[dept] || '📁'}
                  </span>
                  <span className="font-medium text-gray-700 text-xs leading-tight">{dept}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Secondary option link */}
      {!showDepts && (
        <button
          onClick={openDepts}
          className="mt-5 text-sm text-[#8B8578] hover:text-[#3D6B2C] transition-colors"
        >
          Consultar SOPs por área →
        </button>
      )}

      {/* Footer */}
      <p className="mt-10 text-xs text-[#B0AA9E]">Agricole — Los Cabos, México</p>
    </div>
  )
}
